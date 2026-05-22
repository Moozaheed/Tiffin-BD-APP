import { apiClient, storeTokens } from './client';
import { User } from '../../types/user';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>('/api/v1/auth/login', credentials);
  return data;
}

export async function logout(): Promise<void> {
  await apiClient.post('/api/v1/auth/logout');
}

export async function refresh(refreshToken: string): Promise<{ accessToken: string }> {
  const { data } = await apiClient.post<{ accessToken: string }>('/api/v1/auth/refresh', {
    refreshToken,
  });
  return data;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const { data } = await apiClient.patch<{ access_token: string; refresh_token: string }>(
    '/api/v1/auth/change-password',
    { currentPassword, newPassword },
  );
  // Backend issues fresh tokens after password change — persist them so the
  // session stays valid without requiring the user to log in again.
  await storeTokens(data.access_token, data.refresh_token);
}
