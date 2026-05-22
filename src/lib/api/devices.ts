import { apiClient } from './client';

export interface RegisterFcmTokenRequest {
  fcmToken: string;
  branchId: string;
}

export async function registerFcmToken(payload: RegisterFcmTokenRequest): Promise<void> {
  await apiClient.post('/api/v1/devices/register', payload);
}

export async function unregisterFcmToken(): Promise<void> {
  await apiClient.delete('/api/v1/devices/unregister');
}
