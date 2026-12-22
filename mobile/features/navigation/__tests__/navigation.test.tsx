import { Platform } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { TabIcon } from '@/components/layout/TabIcon';
import { HomeScreen } from '@/features/marketplace/screens/HomeScreen';
import { CategoriesScreen } from '@/features/marketplace/screens/CategoriesScreen';
import { CartScreen } from '@/features/cart/screens/CartScreen';
import { BuyerOrdersScreen } from '@/features/orders/screens/BuyerOrdersScreen';
import { ArtisanDashboardScreen } from '@/features/dashboard/screens/ArtisanDashboardScreen';
import { ArtisanMarketplaceScreen } from '@/features/marketplace/screens/ArtisanMarketplaceScreen';
import { CreateProductPlaceholderScreen } from '@/features/product-create/screens/CreateProductPlaceholderScreen';
import { ArtisanOrdersScreen } from '@/features/orders/screens/ArtisanOrdersScreen';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';
import { getAuthRedirect } from '@/features/auth/utils/routeGuard';
import { AuthProvider } from '@/state/auth/AuthContext';
import {
  saveAuthSession,
  loadAuthSession,
  clearAuthSession,
} from '@/services/storage/secureStorage';
import type { AuthSession } from '@/types/user';

import { CartProvider } from '@/state/cart/CartContext';

const buyerSession: AuthSession = {
  accessToken: 'buyer-token',
  user: { id: 'b-1', name: 'Buyer User', email: 'buyer@test.com', role: 'buyer' },
};

const artisanSession: AuthSession = {
  accessToken: 'artisan-token',
  user: { id: 'a-1', name: 'Artisan User', email: 'artisan@test.com', role: 'artisan' },
};

describe('Navigation Shell — TabIcon Component', () => {
  it('renders standard tab icons', async () => {
    const view = await render(
      <TabIcon name="home" color="#2F6B4F" focused={true} />
    );
    expect(view.getByText('⌂')).toBeTruthy();
  });

  it('renders prominent Create Product tab icon for artisan navigation', async () => {
    const view = await render(
      <TabIcon name="create" color="#2F6B4F" focused={false} prominent={true} />
    );
    expect(view.getByText('＋')).toBeTruthy();
  });
});

describe('Navigation Shell — Buyer Screen Renders', () => {
  it('renders Buyer Home screen with marketplace products', async () => {
    const view = await render(<HomeScreen />);
    expect(view.getByText('Artisan Marketplace')).toBeTruthy();
    expect(view.getByText('Featured Handcrafted Products')).toBeTruthy();
  });

  it('renders Buyer Categories screen with craft options', async () => {
    const view = await render(<CategoriesScreen />);
    expect(view.getByText('Craft Categories')).toBeTruthy();
    expect(view.getByText('Choose a Craft')).toBeTruthy();
  });

  it('renders Buyer Cart screen', async () => {
    const view = await render(
      <CartProvider>
        <CartScreen />
      </CartProvider>
    );
    expect(view.getByText('Your Cart is Empty')).toBeTruthy();
    expect(view.getByText('Explore Marketplace')).toBeTruthy();
  });

  it('renders Buyer Orders screen', async () => {
    const view = await render(
      <AuthProvider>
        <BuyerOrdersScreen />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(view.getByText('My Orders')).toBeTruthy();
    });
  });
});

describe('Navigation Shell — Artisan Screen Placeholders', () => {
  it('renders Artisan Dashboard with prominent create action', async () => {
    const view = await render(
      <AuthProvider>
        <ArtisanDashboardScreen />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(view.getByText('Artisan Studio')).toBeTruthy();
      expect(view.getByText('✨ Create New Product')).toBeTruthy();
    });
  });

  it('renders Artisan Marketplace placeholder screen', async () => {
    const view = await render(<ArtisanMarketplaceScreen />);
    expect(view.getByText('Artisan Marketplace')).toBeTruthy();
    expect(view.getByText('Live Catalog Feed')).toBeTruthy();
  });

  it('renders Artisan Create Product placeholder screen', async () => {
    const view = await render(<CreateProductPlaceholderScreen />);
    expect(view.getByText('Create Product')).toBeTruthy();
    expect(view.getByText('Workflow Stages')).toBeTruthy();
  });

  it('renders Artisan Orders screen', async () => {
    const view = await render(
      <AuthProvider>
        <ArtisanOrdersScreen />
      </AuthProvider>
    );
    await waitFor(() => {
      expect(view.getByText('Received Orders')).toBeTruthy();
    });
  });
});


describe('Navigation Shell — Profile & Session Termination', () => {
  it('renders ProfileScreen and handles logout', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(JSON.stringify(buyerSession));

    const view = await render(
      <AuthProvider>
        <ProfileScreen />
      </AuthProvider>
    );

    await waitFor(() => expect(view.getByText('Buyer Profile')).toBeTruthy());
    expect(view.getByText('buyer@test.com')).toBeTruthy();

    const logoutBtn = view.getByRole('button', { name: 'Log out' });
    expect(logoutBtn).toBeTruthy();
    fireEvent.press(logoutBtn);

    await waitFor(() => {
      expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
    });
  });
});

describe('Navigation Shell — Protected Role Routing', () => {
  it('denies unauthenticated access to buyer and artisan shells', () => {
    expect(getAuthRedirect(null, '(buyer)')).toBe('/(auth)/login');
    expect(getAuthRedirect(null, '(artisan)')).toBe('/(auth)/login');
  });

  it('routes buyer users correctly and prevents cross-role access', () => {
    expect(getAuthRedirect(buyerSession.user, '(buyer)')).toBeNull();
    expect(getAuthRedirect(buyerSession.user, '(artisan)')).toBe('/(buyer)');
  });

  it('routes artisan users correctly and prevents cross-role access', () => {
    expect(getAuthRedirect(artisanSession.user, '(artisan)')).toBeNull();
    expect(getAuthRedirect(artisanSession.user, '(buyer)')).toBe('/(artisan)');
  });
});

describe('Web Storage Adapter Compatibility', () => {
  const originalPlatform = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalPlatform });
  });

  it('uses localStorage when running on web platform', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web' });

    const mockStorage: Record<string, string> = {};
    const fakeLocalStorage = {
      getItem: jest.fn((key: string) => mockStorage[key] ?? null),
      setItem: jest.fn((key: string, val: string) => {
        mockStorage[key] = val;
      }),
      removeItem: jest.fn((key: string) => {
        delete mockStorage[key];
      }),
      clear: jest.fn(),
      length: 0,
      key: jest.fn(),
    };

    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: fakeLocalStorage },
      writable: true,
    });

    await saveAuthSession(buyerSession);
    expect(fakeLocalStorage.setItem).toHaveBeenCalledWith(
      'artisan-marketplace.auth-session',
      JSON.stringify(buyerSession)
    );

    const loaded = await loadAuthSession();
    expect(loaded?.user.email).toBe('buyer@test.com');

    await clearAuthSession();
    expect(fakeLocalStorage.removeItem).toHaveBeenCalledWith('artisan-marketplace.auth-session');
  });
});
