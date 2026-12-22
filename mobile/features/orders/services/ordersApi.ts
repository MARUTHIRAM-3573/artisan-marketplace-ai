import { apiClient } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type { CreateOrderInput, Order, OrderItem, OrderStatus } from '@/types/order';

export interface OrderFilter {
  userId?: string;
  artisanName?: string;
  status?: OrderStatus;
}

export interface OrdersService {
  getOrders(filter?: OrderFilter): Promise<Order[]>;
  getOrderById(id: string): Promise<Order | null>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order | null>;
  resetOrders(): Promise<void>;
}

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-1001',
    userId: 'user-buyer-1',
    buyerName: 'Aarav Sharma',
    buyerContact: '+91 98765 43210',
    deliveryAddress: 'Flat 402, Lotus Greens, Sector 45, Noida, Uttar Pradesh - 201301',
    createdAt: '2026-09-08T10:15:00.000Z',
    status: 'delivered',
    paymentMethod: 'UPI',
    subtotal: 5297,
    total: 5297,
    items: [
      {
        productId: 'prod-1',
        productTitle: {
          en: 'Handwoven Chanderi Silk Saree',
          hi: 'हथकरघा चंदेरी सिल्क साड़ी',
        },
        price: 3499,
        quantity: 1,
        category: 'textiles',
        artisanName: 'Kamla Devi',
      },
      {
        productId: 'prod-2',
        productTitle: {
          en: 'Blue Glazed Terracotta Vase',
          hi: 'नीला ग्लेज्ड टेराकोटा फूलदान',
        },
        price: 899,
        quantity: 2,
        category: 'pottery',
        artisanName: 'Rameshwar Prajapati',
      },
    ],
  },
  {
    id: 'ord-1002',
    userId: 'user-buyer-1',
    buyerName: 'Aarav Sharma',
    buyerContact: '+91 98765 43210',
    deliveryAddress: 'Flat 402, Lotus Greens, Sector 45, Noida, Uttar Pradesh - 201301',
    createdAt: '2026-09-10T14:30:00.000Z',
    status: 'dispatched',
    paymentMethod: 'Card',
    subtotal: 1250,
    total: 1250,
    items: [
      {
        productId: 'prod-3',
        productTitle: {
          en: 'Carved Sheesham Wood Keepsake Box',
          hi: 'नक्काशीदार शीशम लकड़ी का स्मृति बक्सा',
        },
        price: 1250,
        quantity: 1,
        category: 'woodwork',
        artisanName: 'Mohammad Yusuf',
      },
    ],
  },
  {
    id: 'ord-1003',
    userId: 'user-buyer-2',
    buyerName: 'Priya Patel',
    buyerContact: '+91 91234 56789',
    deliveryAddress: '12 Heritage Enclave, Civil Lines, Jaipur, Rajasthan - 302006',
    createdAt: '2026-09-11T09:00:00.000Z',
    status: 'confirmed',
    paymentMethod: 'COD',
    subtotal: 5349,
    total: 5349,
    items: [
      {
        productId: 'prod-4',
        productTitle: {
          en: 'Handcrafted Dhokra Brass Elephant Figurine',
          hi: 'हस्तनिर्मित ढोकरा पीतल हाथी मूर्ति',
        },
        price: 1850,
        quantity: 1,
        category: 'metalcraft',
        artisanName: 'Budhram Baghel',
      },
      {
        productId: 'prod-1',
        productTitle: {
          en: 'Handwoven Chanderi Silk Saree',
          hi: 'हथकरघा चंदेरी सिल्क साड़ी',
        },
        price: 3499,
        quantity: 1,
        category: 'textiles',
        artisanName: 'Kamla Devi',
      },
    ],
  },
];

let ordersStore: Order[] = [...INITIAL_ORDERS];

export const mockOrdersApi: OrdersService = {
  async getOrders(filter) {
    let result = [...ordersStore];

    if (filter?.userId) {
      result = result.filter((o) => o.userId === filter.userId);
    }

    if (filter?.artisanName) {
      const artNameLower = filter.artisanName.toLowerCase();
      result = result.filter((o) =>
        o.items.some(
          (item) =>
            item.artisanName &&
            item.artisanName.toLowerCase().includes(artNameLower)
        )
      );
    }

    if (filter?.status) {
      result = result.filter((o) => o.status === filter.status);
    }

    return result.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getOrderById(id) {
    const found = ordersStore.find((o) => o.id === id);
    return found ?? null;
  },

  async createOrder(input) {
    const newOrder: Order = {
      id: `ord-${Date.now().toString().slice(-6)}`,
      userId: input.userId,
      buyerName: input.buyerName,
      buyerContact: input.buyerContact,
      deliveryAddress: input.deliveryAddress,
      items: input.items,
      subtotal: input.subtotal,
      total: input.total,
      paymentMethod: input.paymentMethod,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    ordersStore = [newOrder, ...ordersStore];
    return newOrder;
  },

  async updateOrderStatus(orderId, status) {
    const idx = ordersStore.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    ordersStore[idx] = { ...ordersStore[idx], status };
    return ordersStore[idx];
  },

  async resetOrders() {
    ordersStore = [...INITIAL_ORDERS];
  },
};

interface BackendOrderItemResponse {
  productId: string;
  productTitle: { en: string; hi: string };
  price: number;
  quantity: number;
  category?: string;
  artisanName?: string;
}

interface BackendOrderResponse {
  id: string;
  userId?: string;
  buyerId?: string;
  buyerName?: string;
  buyerContact?: string;
  deliveryAddress?: string;
  items: BackendOrderItemResponse[];
  subtotal: number;
  total: number;
  status: string;
  paymentMethod?: string;
  createdAt?: string;
}

function mapBackendOrder(o: BackendOrderResponse): Order {
  const normalizedStatus = (o.status?.toLowerCase() || 'placed') as OrderStatus;
  return {
    id: String(o.id),
    userId: String(o.userId || o.buyerId || ''),
    buyerName: o.buyerName || 'Customer',
    buyerContact: o.buyerContact || '',
    deliveryAddress: o.deliveryAddress || '',
    items: (o.items || []).map((it) => ({
      productId: String(it.productId),
      productTitle: it.productTitle,
      price: Number(it.price),
      quantity: Number(it.quantity),
      category: it.category || 'craft',
      artisanName: it.artisanName || 'Artisan',
    })),
    subtotal: Number(o.subtotal || o.total),
    total: Number(o.total),
    status: normalizedStatus,
    paymentMethod: o.paymentMethod || 'Simulated Card',
    createdAt: o.createdAt || new Date().toISOString(),
  };
}

export const realOrdersApi: OrdersService = {
  async getOrders(filter) {
    try {
      // If filtering by artisanName or if artisan view requested, use artisan orders endpoint
      const isArtisanQuery = Boolean(filter?.artisanName);
      const endpoint = isArtisanQuery ? apiEndpoints.orders.artisan : apiEndpoints.orders.mine;

      const backendOrders = await apiClient<BackendOrderResponse[]>(endpoint, { method: 'GET' });
      let mapped = backendOrders.map(mapBackendOrder);

      if (filter?.status) {
        mapped = mapped.filter((o) => o.status === filter.status);
      }

      return mapped;
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockOrdersApi.getOrders(filter);
      }
      throw err;
    }
  },

  async getOrderById(id) {
    try {
      // Try buyer endpoint first, then artisan endpoint
      let backendOrder: BackendOrderResponse;
      try {
        backendOrder = await apiClient<BackendOrderResponse>(apiEndpoints.orders.byId(id), { method: 'GET' });
      } catch (e) {
        backendOrder = await apiClient<BackendOrderResponse>(apiEndpoints.orders.artisanById(id), { method: 'GET' });
      }
      return mapBackendOrder(backendOrder);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return null;
      }
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockOrdersApi.getOrderById(id);
      }
      throw err;
    }
  },

  async createOrder(input) {
    try {
      const backendOrder = await apiClient<BackendOrderResponse>(apiEndpoints.orders.checkout, {
        method: 'POST',
        body: {
          items: input.items.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
          })),
          buyerName: input.buyerName,
          buyerContact: input.buyerContact,
          deliveryAddress: input.deliveryAddress,
          paymentMethod: input.paymentMethod || 'SIMULATED_CARD',
          subtotal: input.subtotal,
          total: input.total,
        },
      });

      return mapBackendOrder(backendOrder);
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockOrdersApi.createOrder(input);
      }
      throw err;
    }
  },

  async updateOrderStatus(orderId, status) {
    return mockOrdersApi.updateOrderStatus(orderId, status);
  },

  async resetOrders() {
    return mockOrdersApi.resetOrders();
  },
};

export const ordersApi: OrdersService = realOrdersApi;
