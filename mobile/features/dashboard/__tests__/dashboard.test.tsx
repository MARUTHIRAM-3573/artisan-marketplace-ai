import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AuthProvider } from '@/state/auth/AuthContext';
import { dashboardApi } from '../services/dashboardApi';
import { ArtisanDashboardScreen } from '../screens/ArtisanDashboardScreen';
import { MyProductsScreen } from '@/features/my-products/screens/MyProductsScreen';
import { ProductEditScreen } from '@/features/my-products/screens/ProductEditScreen';
import { ArtisanOrdersScreen } from '@/features/orders/screens/ArtisanOrdersScreen';
import { marketplaceApi } from '@/features/marketplace/services/marketplaceApi';

describe('Increment 7 — Artisan Dashboard Service', () => {
  it('aggregates studio metrics, products, and recent orders', async () => {
    const data = await dashboardApi.getDashboardData('Kamla Devi');

    expect(data.metrics.totalProducts).toBeGreaterThan(0);
    expect(data.metrics.inStockProducts).toBeGreaterThanOrEqual(0);
    expect(data.metrics.totalOrders).toBeGreaterThanOrEqual(0);
    expect(data.metrics.totalRevenue).toBeGreaterThan(0);
    expect(data.products.length).toBeGreaterThan(0);
  });

  it('retrieves products specific to artisan', async () => {
    const products = await dashboardApi.getArtisanProducts('Kamla Devi');
    expect(products.length).toBeGreaterThan(0);
  });

  it('retrieves orders associated with artisan creations', async () => {
    const orders = await dashboardApi.getArtisanOrders('Kamla Devi');
    expect(orders.length).toBeGreaterThan(0);
  });
});

describe('Increment 7 — Artisan Dashboard Screen', () => {
  it('renders studio metrics, quick actions, and recent activity', async () => {
    await render(
      <AuthProvider>
        <ArtisanDashboardScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Artisan Studio')).toBeTruthy();
      expect(screen.getByText('Total Sales')).toBeTruthy();
      expect(screen.getByText('Total Orders')).toBeTruthy();
      expect(screen.getByText('Active Orders')).toBeTruthy();
      expect(screen.getByText('Catalog Items')).toBeTruthy();
      expect(screen.getByText('✨ Create New Product')).toBeTruthy();
      expect(screen.getByText('Manage Products Catalog')).toBeTruthy();
    });
  });
});

describe('Increment 7 — Artisan Products Catalog & Inspection', () => {
  it('renders published catalog list with stock badges and prices', async () => {
    await render(
      <AuthProvider>
        <MyProductsScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('My Craft Products')).toBeTruthy();
      expect(screen.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
      expect(screen.getByText('In Stock')).toBeTruthy();
      expect(screen.getByText('₹3,499')).toBeTruthy();
    });
  });

  it('renders product inspection screen with pricing and materials', async () => {
    jest.spyOn(marketplaceApi, 'getProductById').mockResolvedValueOnce({
      id: 'prod-1',
      title: { en: 'Handwoven Chanderi Silk Saree', hi: 'चंदेरी सिल्क साड़ी' },
      description: { en: 'Handcrafted silk saree.', hi: 'साड़ी' },
      price: 3499,
      category: 'textiles',
      materials: ['Silk', 'Zari'],
      artisanName: 'Kamla Devi',
      artisanLocation: 'Chanderi, MP',
      inStock: true,
    });

    await render(
      <AuthProvider>
        <ProductEditScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
      expect(screen.getByText('Selling Price')).toBeTruthy();
      expect(screen.getByText('Active / In Stock')).toBeTruthy();
      expect(screen.getByText('Silk')).toBeTruthy();
      expect(screen.getByText('Zari')).toBeTruthy();
    });
  });
});

describe('Increment 7 — Artisan Orders Screen', () => {
  it('renders received orders for artisan fulfillment', async () => {
    await render(
      <AuthProvider>
        <ArtisanOrdersScreen />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Received Orders')).toBeTruthy();
      expect(screen.getAllByText('Total Order Value').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Customer Details').length).toBeGreaterThan(0);
    });

  });
});
