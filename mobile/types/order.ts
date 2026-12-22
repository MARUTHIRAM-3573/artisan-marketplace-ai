import type { LocalizedText } from './product';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  productId: string;
  productTitle: LocalizedText;
  price: number;
  quantity: number;
  category: string;
  artisanName: string;
}

export interface Order {
  id: string;
  userId: string;
  buyerName: string;
  buyerContact: string;
  deliveryAddress: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  paymentMethod: string;
}

export interface CreateOrderInput {
  userId: string;
  buyerName: string;
  buyerContact: string;
  deliveryAddress: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  paymentMethod: string;
}
