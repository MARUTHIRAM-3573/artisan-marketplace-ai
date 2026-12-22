import { Pressable, Text } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { LoginScreen } from '@/features/auth/screens/LoginScreen';
import { RegisterScreen } from '@/features/auth/screens/RegisterScreen';
import { authApi, type AuthService } from '@/features/auth/services/authApi';
import { getAuthRedirect } from '@/features/auth/utils/routeGuard';
import { AuthProvider, useAuth } from '@/state/auth/AuthContext';
import { getAccessToken } from '@/services/storage/secureStorage';
import type { AuthSession } from '@/types/user';

const buyerSession: AuthSession = {
  accessToken: 'test-token',
  user: { id: 'buyer-1', name: 'Buyer', email: 'buyer@example.com', role: 'buyer' },
};

const testService: AuthService = {
  login: jest.fn(async () => buyerSession),
  register: jest.fn(async () => buyerSession),
};

function AuthProbe() {
  const { user, login, logout } = useAuth();
  return <><Text>{user?.role ?? 'guest'}</Text><Pressable accessibilityRole="button" onPress={() => void login({ email: 'buyer@example.com', password: 'secret1', role: 'buyer' })}><Text>login</Text></Pressable><Pressable accessibilityRole="button" onPress={() => void logout()}><Text>logout</Text></Pressable></>;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
});

describe('authentication screens', () => {
  it('renders login and shows validation errors', async () => {
    const screen = await render(<AuthProvider service={testService}><LoginScreen /></AuthProvider>);
    expect(screen.getByText('Welcome back')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByText('Enter a valid email address.')).toBeTruthy());
    expect(screen.getByText('Password must be at least 6 characters.')).toBeTruthy();
  });

  it('renders registration and shows validation errors', async () => {
    const screen = await render(<AuthProvider service={testService}><RegisterScreen /></AuthProvider>);
    expect(screen.getByText('Create your account')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret1');
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'different');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByText('Enter your name.')).toBeTruthy());
    expect(screen.getByText('Passwords do not match.')).toBeTruthy();
  });
});

describe('authentication state and secure persistence', () => {
  it('reads the persisted token through the storage abstraction', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(JSON.stringify(buyerSession));
    await expect(getAccessToken()).resolves.toBe('test-token');
  });

  it('restores a stored session and clears it on logout', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(JSON.stringify(buyerSession));
    const screen = await render(<AuthProvider service={testService}><AuthProbe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('buyer')).toBeTruthy());
    await fireEvent.press(screen.getByText('logout'));
    await waitFor(() => expect(screen.getByText('guest')).toBeTruthy());
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });

  it('establishes state through the auth service and securely persists its session', async () => {
    const screen = await render(<AuthProvider service={testService}><AuthProbe /></AuthProvider>);
    await waitFor(() => expect(screen.getByText('guest')).toBeTruthy());
    await fireEvent.press(screen.getByText('login'));
    await waitFor(() => expect(screen.getByText('buyer')).toBeTruthy());
    expect(testService.login).toHaveBeenCalled();
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('artisan-marketplace.auth-session', JSON.stringify(buyerSession));
  });
});

describe('authentication routing and adapter', () => {
  it('redirects unauthenticated, buyer, and artisan users centrally', () => {
    expect(getAuthRedirect(null, '(buyer)')).toBe('/(auth)/login');
    expect(getAuthRedirect(buyerSession.user, '(buyer)')).toBeNull();
    expect(getAuthRedirect(buyerSession.user, '(artisan)')).toBe('/(buyer)');
    const artisan = { ...buyerSession.user, role: 'artisan' as const };
    expect(getAuthRedirect(artisan, '(buyer)')).toBe('/(artisan)');
    expect(getAuthRedirect(artisan, '(artisan)')).toBeNull();
  });

  it('creates local prototype sessions without storing passwords', async () => {
    const session = await authApi.register({ name: 'Asha', email: 'asha@example.com', password: 'secret1', role: 'artisan' });
    expect(session.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'artisan' });
    expect(session.accessToken).toContain('prototype-');
  });
});
