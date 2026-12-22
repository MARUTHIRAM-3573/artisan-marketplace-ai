import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/state/auth/AuthContext';
import { CartProvider } from '@/state/cart/CartContext';
import { AuthGate } from '@/features/auth/components/AuthGate';

export default function RootLayout() {
  return (
    <AuthProvider>
      <CartProvider>
        <StatusBar style="dark" />
        <AuthGate>
          <Stack screenOptions={{ headerShown: false }} />
        </AuthGate>
      </CartProvider>
    </AuthProvider>
  );
}

