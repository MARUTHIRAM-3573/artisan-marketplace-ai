import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AuthProvider } from '@/state/auth/AuthContext';
import { ordersApi } from '../services/ordersApi';
import { BuyerOrdersScreen } from '../screens/BuyerOrdersScreen';
import { OrderDetailScreen } from '../screens/OrderDetailScreen';
import { useRouter } from 'expo-router';

describe('Increment 6 — Orders API Service', () => {
  beforeEach(async () => {
    await ordersApi.resetOrders();
  });

  it('retrieves orders for buyer and artisan filter', async () => {
    const allOrders = await ordersApi.getOrders();
    expect(allOrders.length).toBeGreaterThanOrEqual(3);

    const buyerOrders = await ordersApi.getOrders({ userId: 'user-buyer-1' });
    expect(buyerOrders.length).toBe(2);
    expect(buyerOrders.every((o) => o.userId === 'user-buyer-1')).toBe(true);

    const kamlaOrders = await ordersApi.getOrders({ artisanName: 'Kamla Devi' });
    expect(kamlaOrders.length).toBeGreaterThan(0);
  });

  it('retrieves single order by ID and null for invalid ID', async () => {
    const order = await ordersApi.getOrderById('ord-1001');
    expect(order).not.toBeNull();
    expect(order?.id).toBe('ord-1001');

    const notFound = await ordersApi.getOrderById('non-existent-order');
    expect(notFound).toBeNull();
  });

  it('creates new order and adds it to the repository', async () => {
    const created = await ordersApi.createOrder({
      userId: 'user-buyer-test',
      buyerName: 'Rohan Gupta',
      buyerContact: '+91 99999 88888',
      deliveryAddress: '55 Park Street, Kolkata - 700016',
      items: [
        {
          productId: 'prod-1',
          productTitle: { en: 'Silk Saree', hi: 'सिल्क साड़ी' },
          price: 3499,
          quantity: 1,
          category: 'textiles',
          artisanName: 'Kamla Devi',
        },
      ],
      subtotal: 3499,
      total: 3499,
      paymentMethod: 'UPI',
    });

    expect(created.id).toBeTruthy();
    expect(created.status).toBe('confirmed');

    const fetched = await ordersApi.getOrderById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.buyerName).toBe('Rohan Gupta');
  });
});

describe('Increment 6 — Buyer Orders Screen', () => {
  it('displays orders list with total amounts and status badges', async () => {
    await render(
      <AuthProvider>
        <BuyerOrdersScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('My Orders')).toBeTruthy();
      expect(screen.getByText('#ord-1001')).toBeTruthy();
      expect(screen.getByText('Delivered')).toBeTruthy();
      expect(screen.getByText('₹5,297')).toBeTruthy();
    });
  });
});

describe('Increment 6 — Order Details Screen', () => {
  it('displays order line items, fulfillment details, and delivery info', async () => {
    jest.spyOn(ordersApi, 'getOrderById').mockResolvedValueOnce({
      id: 'ord-test-99',
      userId: 'user-buyer-1',
      buyerName: 'Aarav Sharma',
      buyerContact: '+91 98765 43210',
      deliveryAddress: 'Flat 402, Lotus Greens, Sector 45, Noida - 201301',
      createdAt: '2026-09-11T10:00:00.000Z',
      status: 'confirmed',
      paymentMethod: 'UPI',
      subtotal: 3499,
      total: 3499,
      items: [
        {
          productId: 'prod-1',
          productTitle: { en: 'Handwoven Chanderi Silk Saree', hi: 'साड़ी' },
          price: 3499,
          quantity: 1,
          category: 'textiles',
          artisanName: 'Kamla Devi',
        },
      ],
    });

    await render(
      <AuthProvider>
        <OrderDetailScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Order #ord-test-99')).toBeTruthy();
      expect(screen.getByText('Order Confirmed')).toBeTruthy();
      expect(screen.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
      expect(screen.getByText('By Kamla Devi')).toBeTruthy();
      expect(screen.getByText('Aarav Sharma')).toBeTruthy();
      expect(screen.getByText('Flat 402, Lotus Greens, Sector 45, Noida - 201301')).toBeTruthy();
    });
  });

  it('safely handles non-existent order with EmptyState', async () => {
    jest.spyOn(ordersApi, 'getOrderById').mockResolvedValueOnce(null);

    await render(
      <AuthProvider>
        <OrderDetailScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Order Not Found')).toBeTruthy();
    });
  });
});
