import { apiClient } from './client';
import type { Order, OrderStatus, OrderSource } from '../../types/order';

export interface OrderFilters {
  status?: OrderStatus;
  source?: OrderSource;
  page?: number;
  limit?: number;
}

export interface OrdersResponse {
  data: Order[];
  meta: { page: number; limit: number; total: number };
}

export async function fetchOrders(filters: OrderFilters = {}): Promise<Order[]> {
  const params: Record<string, string | number> = { limit: filters.limit ?? 100 };
  if (filters.status) params.status = filters.status;
  if (filters.source) params.source = filters.source;
  if (filters.page) params.page = filters.page;

  const { data } = await apiClient.get<OrdersResponse | Order[]>('/api/v1/orders', { params });
  // Handle both paginated and plain array responses
  if (Array.isArray(data)) return data;
  return (data as OrdersResponse).data ?? [];
}

export async function fetchOrderById(id: string): Promise<Order> {
  const { data } = await apiClient.get<Order>(`/api/v1/orders/${id}`);
  return data;
}

export async function acceptOrder(id: string): Promise<Order> {
  const { data } = await apiClient.patch<Order>(`/api/v1/orders/${id}/accept`);
  return data;
}
