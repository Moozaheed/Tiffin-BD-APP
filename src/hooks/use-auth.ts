import { useState, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import messaging from '@react-native-firebase/messaging';
import * as authApi from '../lib/api/auth';
import * as devicesApi from '../lib/api/devices';
import {
  storeTokens,
  getAccessToken,
  getRefreshToken,
  clearTokens,
  triggerUnauthenticated,
} from '../lib/api/client';
import { useAuthStore } from '../store/auth.store';
import { useAlertStore } from '../store/alert.store';
import { User } from '../types/user';

interface JwtPayload {
  sub: string;
  username: string;
  role: string;
  branchId: string;
  exp: number;
  must_change_password: boolean;
}

export type AuthBootstrapResult = 'authenticated' | 'unauthenticated' | 'must_change_password' | 'error';

export function useAuth() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setUser = useAuthStore((s) => s.setUser);
  const clearAuthStore = useAuthStore((s) => s.clearAuth);
  const stopAllAlerts = useAlertStore((s) => s.stopAllAlerts);

  const hydrateFromToken = useCallback(
    (accessToken: string) => {
      const payload = jwtDecode<JwtPayload>(accessToken);
      const user: User = {
        id: payload.sub,
        username: payload.username,
        role: payload.role as User['role'],
        branchId: payload.branchId,
      };
      setUser(user, payload.branchId);
      return user;
    },
    [setUser],
  );

  const registerFcmToken = useCallback(async (branchId: string) => {
    try {
      const fcmToken = await messaging().getToken();
      await devicesApi.registerFcmToken({ fcmToken, branchId });
    } catch {
      // FCM registration failure is non-fatal — Socket.IO still works in foreground
    }
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<'authenticated' | 'must_change_password' | 'error'> => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await authApi.login({ username, password });
        await storeTokens(response.accessToken, response.refreshToken);
        const user = hydrateFromToken(response.accessToken);
        const payload = jwtDecode<JwtPayload>(response.accessToken);
        if (payload.must_change_password) {
          return 'must_change_password';
        }
        await registerFcmToken(user.branchId);
        return 'authenticated';
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number } };
        if (axiosErr?.response?.status === 401) {
          setError('Invalid username or password');
        } else {
          setError('Network error. Please check your connection.');
        }
        return 'error';
      } finally {
        setIsLoading(false);
      }
    },
    [hydrateFromToken, registerFcmToken],
  );

  const logout = useCallback(async () => {
    stopAllAlerts();

    // Server-side cleanup runs first while the token is still valid.
    // Both are fire-and-forget — network failures are non-fatal.
    authApi.logout().catch(() => {});
    devicesApi.unregisterFcmToken().catch(() => {});

    // Clear local state — caller is responsible for navigation.
    await clearTokens();
    clearAuthStore();
  }, [clearAuthStore, stopAllAlerts]);

  const bootstrap = useCallback(async (): Promise<AuthBootstrapResult> => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        return 'unauthenticated';
      }

      const payload = jwtDecode<JwtPayload>(accessToken);
      const nowSec = Date.now() / 1000;

      if (payload.exp > nowSec) {
        hydrateFromToken(accessToken);
        if (payload.must_change_password) {
          return 'must_change_password';
        }
        await registerFcmToken(payload.branchId);
        return 'authenticated';
      }

      // Token expired — try silent refresh
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearTokens();
        return 'unauthenticated';
      }

      const refreshed = await authApi.refresh(refreshToken);
      await storeTokens(refreshed.accessToken, refreshToken);
      hydrateFromToken(refreshed.accessToken);
      const refreshedPayload = jwtDecode<JwtPayload>(refreshed.accessToken);
      if (refreshedPayload.must_change_password) {
        return 'must_change_password';
      }
      await registerFcmToken(refreshedPayload.branchId);
      return 'authenticated';
    } catch {
      await clearTokens();
      clearAuthStore();
      return 'error';
    }
  }, [hydrateFromToken, registerFcmToken, clearAuthStore]);

  return { login, logout, bootstrap, isLoading, error, clearError: () => setError(null) };
}
