export const apiEndpoints = {
  auth: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    me: '/api/auth/me',
  },
  users: {
    me: '/api/users/me',
  },
  marketplace: {
    products: '/api/marketplace/products',
    productById: (id: string) => `/api/marketplace/products/${id}`,
    categories: '/api/marketplace/categories',
  },
  products: {
    publish: '/api/products',
    mine: '/api/products/mine',
    byId: (id: string) => `/api/products/${id}`,
    status: (id: string) => `/api/products/${id}/status`,
  },
  orders: {
    checkout: '/api/orders',
    mine: '/api/orders/mine',
    byId: (id: string) => `/api/orders/${id}`,
    artisan: '/api/orders/artisan',
    artisanById: (id: string) => `/api/orders/artisan/${id}`,
  },
  ai: {
    enhanceImage: '/api/ai/enhance-image',
    voiceCatalog: '/api/ai/voice-catalog',
    recommendPrice: '/api/ai/recommend-price',
  },
  dashboard: {
    summary: '/api/dashboard/summary',
  },
} as const;
