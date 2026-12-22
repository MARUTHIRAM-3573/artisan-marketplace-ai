import { apiClient, getFullMediaUrl } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import { marketplaceApi } from '@/features/marketplace/services/marketplaceApi';
import { ordersApi } from '@/features/orders/services/ordersApi';
import type { Order } from '@/types/order';
import type { Product } from '@/types/product';

export interface ArtisanDashboardMetrics {
  totalProducts: number;
  inStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  fulfilledOrders: number;
  totalRevenue: number;
}

export interface ArtisanDashboardData {
  metrics: ArtisanDashboardMetrics;
  recentOrders: Order[];
  products: Product[];
}

export interface ArtisanDashboardService {
  getDashboardData(artisanName?: string): Promise<ArtisanDashboardData>;
  getArtisanProducts(artisanName?: string): Promise<Product[]>;
  getArtisanOrders(artisanName?: string): Promise<Order[]>;
}

export const mockDashboardApi: ArtisanDashboardService = {
  async getArtisanProducts(artisanName = 'Kamla Devi') {
    const allProducts = await marketplaceApi.getProducts();
    const artNameLower = artisanName.toLowerCase();
    const matched = allProducts.filter((p) =>
      p.artisanName.toLowerCase().includes(artNameLower)
    );
    return matched.length > 0 ? matched : allProducts.slice(0, 3);
  },

  async getArtisanOrders(artisanName = 'Kamla Devi') {
    const orders = await ordersApi.getOrders({ artisanName });
    if (orders.length === 0) {
      return await ordersApi.getOrders();
    }
    return orders;
  },

  async getDashboardData(artisanName = 'Kamla Devi') {
    const products = await this.getArtisanProducts(artisanName);
    const orders = await this.getArtisanOrders(artisanName);

    const totalProducts = products.length;
    const inStockProducts = products.filter((p) => p.inStock).length;
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(
      (o) => o.status === 'confirmed' || o.status === 'dispatched' || o.status === 'placed'
    ).length;
    const fulfilledOrders = orders.filter((o) => o.status === 'delivered').length;

    const totalRevenue = orders.reduce((sum, ord) => {
      const artisanItemTotal = ord.items
        .filter(
          (it) =>
            !it.artisanName ||
            it.artisanName.toLowerCase().includes(artisanName.toLowerCase())
        )
        .reduce((s, it) => s + it.price * it.quantity, 0);

      return sum + (artisanItemTotal > 0 ? artisanItemTotal : ord.total);
    }, 0);

    return {
      metrics: {
        totalProducts,
        inStockProducts,
        totalOrders,
        pendingOrders,
        fulfilledOrders,
        totalRevenue,
      },
      recentOrders: orders.slice(0, 5),
      products,
    };
  },
};

interface BackendProductItem {
  id: string;
  title: { en: string; hi: string };
  description: { en: string; hi: string };
  price: number;
  category: string;
  materials?: string[];
  artisanName?: string;
  imageUrl?: string;
  status?: string;
}

interface BackendDashboardResponse {
  metrics: {
    totalProducts: number;
    inStockProducts: number;
    totalOrders: number;
    pendingOrders: number;
    fulfilledOrders: number;
    totalRevenue: number;
  };
  recentOrders: Array<{
    id: string;
    userId?: string;
    buyerName?: string;
    buyerContact?: string;
    deliveryAddress?: string;
    items: Array<{
      productId: string;
      productTitle: { en: string; hi: string };
      price: number;
      quantity: number;
      category?: string;
      artisanName?: string;
    }>;
    subtotal: number;
    total: number;
    status: string;
    paymentMethod?: string;
    createdAt?: string;
  }>;
  products: BackendProductItem[];
}

function mapProduct(p: BackendProductItem): Product {
  return {
    id: String(p.id),
    title: p.title,
    description: p.description,
    price: Number(p.price),
    category: p.category || 'craft',
    materials: p.materials || [],
    artisanName: p.artisanName || 'Artisan',
    imageUrl: getFullMediaUrl(p.imageUrl),
    inStock: p.status ? p.status.toUpperCase() === 'PUBLISHED' : true,
  };
}

export const realDashboardApi: ArtisanDashboardService = {
  async getDashboardData(_artisanName?: string): Promise<ArtisanDashboardData> {
    try {
      const res = await apiClient<BackendDashboardResponse>(apiEndpoints.dashboard.summary, {
        method: 'GET',
      });

      return {
        metrics: {
          totalProducts: Number(res.metrics.totalProducts || 0),
          inStockProducts: Number(res.metrics.inStockProducts || 0),
          totalOrders: Number(res.metrics.totalOrders || 0),
          pendingOrders: Number(res.metrics.pendingOrders || 0),
          fulfilledOrders: Number(res.metrics.fulfilledOrders || 0),
          totalRevenue: Number(res.metrics.totalRevenue || 0),
        },
        recentOrders: (res.recentOrders || []).map((o) => ({
          id: String(o.id),
          userId: String(o.userId || ''),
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
          status: (o.status?.toLowerCase() || 'placed') as any,
          paymentMethod: o.paymentMethod || 'Simulated Card',
          createdAt: o.createdAt || new Date().toISOString(),
        })),
        products: (res.products || []).map(mapProduct),
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockDashboardApi.getDashboardData(_artisanName);
      }
      throw err;
    }
  },

  async getArtisanProducts(_artisanName?: string): Promise<Product[]> {
    try {
      const products = await apiClient<BackendProductItem[]>(apiEndpoints.products.mine, {
        method: 'GET',
      });
      return products.map(mapProduct);
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockDashboardApi.getArtisanProducts(_artisanName);
      }
      throw err;
    }
  },

  async getArtisanOrders(_artisanName?: string): Promise<Order[]> {
    try {
      return await ordersApi.getOrders({ artisanName: _artisanName || 'artisan' });
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockDashboardApi.getArtisanOrders(_artisanName);
      }
      throw err;
    }
  },
};

export const dashboardApi: ArtisanDashboardService = realDashboardApi;
