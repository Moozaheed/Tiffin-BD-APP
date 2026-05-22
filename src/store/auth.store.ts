import { create } from 'zustand';
import { User } from '../types/user';

interface AuthState {
  user: User | null;
  branchId: string | null;
  isAuthenticated: boolean;
  setUser: (user: User, branchId: string) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  branchId: null,
  isAuthenticated: false,
  setUser: (user, branchId) => set({ user, branchId, isAuthenticated: true }),
  clearAuth: () => set({ user: null, branchId: null, isAuthenticated: false }),
}));
