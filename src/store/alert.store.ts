import { create } from 'zustand';
import type { Order } from '../types/order';

interface AlertState {
  alertOrder: Order | null;
  setAlertOrder: (order: Order) => void;
  clearAlert: (orderId: string) => void;
  stopAllAlerts: () => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alertOrder: null,

  setAlertOrder: (order) => set({ alertOrder: order }),

  clearAlert: (orderId) => {
    if (get().alertOrder?.id === orderId) {
      set({ alertOrder: null });
    }
  },

  stopAllAlerts: () => set({ alertOrder: null }),
}));
