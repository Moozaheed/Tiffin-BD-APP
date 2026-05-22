import { create } from 'zustand';
import type { Order, OrderStatus } from '../types/order';

function sorted(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => {
    if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
    if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

interface OrderQueueState {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  setOrders: (orders: Order[]) => void;
  prependOrder: (order: Order) => void;
  updateOrderStatus: (
    id: string,
    status: OrderStatus,
    meta?: { acceptedAt?: string; acceptedBy?: string; escalatedAt?: string },
  ) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useOrderQueueStore = create<OrderQueueState>((set) => ({
  orders: [],
  isLoading: false,
  error: null,

  setOrders: (orders) => set({ orders: sorted(orders) }),

  prependOrder: (order) =>
    set((s) => ({ orders: sorted([order, ...s.orders]) })),

  updateOrderStatus: (id, status, meta) =>
    set((s) => ({
      orders: sorted(
        s.orders.map((o) =>
          o.id === id
            ? {
                ...o,
                status,
                acceptedAt: meta?.acceptedAt ?? o.acceptedAt,
                acceptedBy: meta?.acceptedBy ?? o.acceptedBy,
                escalatedAt: meta?.escalatedAt ?? o.escalatedAt,
              }
            : o,
        ),
      ),
    })),

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
