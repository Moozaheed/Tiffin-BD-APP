import { apiClient } from './client';

export interface Branch {
  id: string;
  name: string;
  chilly_pos_id?: string;
}

export async function fetchBranch(id: string): Promise<Branch> {
  const { data } = await apiClient.get<Branch>(`/api/v1/branches/${id}`);
  return data;
}
