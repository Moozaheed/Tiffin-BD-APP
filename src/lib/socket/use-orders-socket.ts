import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../../constants/config';
import { getAccessToken } from '../api/client';
import { useAlertStore } from '../../store/alert.store';
import { useOrderQueueStore } from '../../store/order-queue.store';
import type { Order, OrderStatus } from '../../types/order';

type AcceptedPayload = {
  orderId: string;
  branchId: string | null;
  acceptedBy: string;
  acceptedAt: string;
};

type EscalatedPayload = {
  orderId: string;
  branchId: string | null;
  escalatedAt: string;
  reason: string;
};

export function useOrdersSocket(): void {
  useEffect(() => {
    let socket: Socket | null = null;

    getAccessToken().then((token) => {
      if (!token) return;

      socket = io(API_BASE_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });

      socket.on('order.created', (order: Order) => {
        useOrderQueueStore.getState().prependOrder(order);
        useAlertStore.getState().setAlertOrder(order);
      });

      socket.on('order.accepted', ({ orderId, acceptedAt, acceptedBy }: AcceptedPayload) => {
        useOrderQueueStore.getState().updateOrderStatus(orderId, 'ACCEPTED' as OrderStatus, {
          acceptedAt,
          acceptedBy,
        });
        useAlertStore.getState().clearAlert(orderId);
      });

      socket.on('order.escalated', ({ orderId, escalatedAt }: EscalatedPayload) => {
        useOrderQueueStore.getState().updateOrderStatus(orderId, 'ESCALATED' as OrderStatus, {
          escalatedAt,
        });
        useAlertStore.getState().clearAlert(orderId);
      });
    });

    return () => {
      socket?.disconnect();
    };
  }, []);
}
