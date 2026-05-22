export type OrderStatus = 'PENDING' | 'ACCEPTED' | 'ESCALATED';

export type OrderSource = 'WEBSITE' | 'FOODPANDA' | 'PATHAO' | 'FOODIE' | 'CHILLI_POS';

export type OrderType = 'DELIVERY' | 'PICKUP' | 'DINE_IN';

export interface OrderItem {
  externalItemId?: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
}

export interface CustomerInfo {
  name: string;
  phone?: string;
  address?: string;
  deliveryArea?: string;
  notes?: string;  // adapter stores as 'notes'
  note?: string;   // fallback: some orders stored as 'note'
}

export interface OrderHistoryEntry {
  id: string;
  orderId: string;
  status: OrderStatus;
  changedBy: string | null;
  note: string | null;
  changedAt: string;
}

export interface Order {
  id: string;
  externalId: string;
  source: OrderSource;
  orderType: OrderType;
  status: OrderStatus;
  branchId: string | null;
  branchName?: string | null;
  customer: CustomerInfo;
  items: OrderItem[];
  totalAmount: number;
  rawPayload?: Record<string, unknown>;
  acceptedBy: string | null;
  acceptedAt: string | null;
  escalatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  history?: OrderHistoryEntry[];
}
