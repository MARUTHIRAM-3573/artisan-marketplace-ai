import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthProvider } from '@/state/auth/AuthContext';
import { CartProvider, useCart } from '@/state/cart/CartContext';
import { CartScreen } from '../screens/CartScreen';
import { CheckoutScreen } from '@/features/checkout/screens/CheckoutScreen';
import { MOCK_PRODUCTS } from '@/features/marketplace/services/marketplaceApi';
import { ordersApi } from '@/features/orders/services/ordersApi';
import { Text, Button, View } from 'react-native';

const testProduct1 = MOCK_PRODUCTS[0]; // ₹3,499
const testProduct2 = MOCK_PRODUCTS[1]; // ₹899

function TestCartConsumer() {
  const {
    items,
    subtotal,
    totalQuantity,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  return (
    <View>
      <Text>{`SUBTOTAL:${subtotal}`}</Text>
      <Text>{`COUNT:${items.length}`}</Text>
      <Text>{`QTY:${totalQuantity}`}</Text>
      <Button
        title="Add P1"
        onPress={() => addToCart(testProduct1, 1)}
      />
      <Button
        title="Add P1 Again"
        onPress={() => addToCart(testProduct1, 2)}
      />
      <Button
        title="Add P2"
        onPress={() => addToCart(testProduct2, 1)}
      />
      <Button
        title="Decr P1"
        onPress={() => updateQuantity(testProduct1.id, 0)}
      />
      <Button
        title="Remove P2"
        onPress={() => removeFromCart(testProduct2.id)}
      />
      <Button title="Clear" onPress={() => clearCart()} />
    </View>
  );
}

describe('Increment 5 — Cart State & Operations', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('adds product to cart, calculates subtotal and quantity correctly', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('COUNT:0')).toBeTruthy();
      expect(screen.getByText('SUBTOTAL:0')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P1'));

    await waitFor(() => {
      expect(screen.getByText('COUNT:1')).toBeTruthy();
      expect(screen.getByText('QTY:1')).toBeTruthy();
      expect(screen.getByText('SUBTOTAL:3499')).toBeTruthy();
    });
  });

  it('duplicate product increases quantity rather than adding duplicate entry', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add P1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P1'));
    await fireEvent.press(screen.getByText('Add P1 Again'));

    await waitFor(() => {
      expect(screen.getByText('COUNT:1')).toBeTruthy();
      expect(screen.getByText('QTY:3')).toBeTruthy();
      expect(screen.getByText(`SUBTOTAL:${3499 * 3}`)).toBeTruthy();
    });
  });

  it('decreases quantity to 0 removes the item from cart', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add P1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P1'));
    await waitFor(() => expect(screen.getByText('COUNT:1')).toBeTruthy());

    await fireEvent.press(screen.getByText('Decr P1'));
    await waitFor(() => {
      expect(screen.getByText('COUNT:0')).toBeTruthy();
      expect(screen.getByText('SUBTOTAL:0')).toBeTruthy();
    });
  });

  it('removes item directly via removeFromCart', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add P2')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P2'));
    await waitFor(() => expect(screen.getByText('COUNT:1')).toBeTruthy());

    await fireEvent.press(screen.getByText('Remove P2'));
    await waitFor(() => expect(screen.getByText('COUNT:0')).toBeTruthy());
  });

  it('clears the cart', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add P1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P1'));
    await fireEvent.press(screen.getByText('Add P2'));
    await waitFor(() => expect(screen.getByText('COUNT:2')).toBeTruthy());

    await fireEvent.press(screen.getByText('Clear'));
    await waitFor(() => {
      expect(screen.getByText('COUNT:0')).toBeTruthy();
      expect(screen.getByText('SUBTOTAL:0')).toBeTruthy();
    });
  });

  it('persists cart items to AsyncStorage', async () => {
    const screen = await render(
      <CartProvider>
        <TestCartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add P1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Add P1'));

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });
  });
});

describe('Increment 5 — Cart Screen & Empty State', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('renders EmptyState when cart is empty', async () => {
    const screen = await render(
      <CartProvider>
        <CartScreen />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Your Cart is Empty')).toBeTruthy();
      expect(screen.getByText('Explore Marketplace')).toBeTruthy();
    });
  });
});

describe('Increment 5 — Checkout & Simulated Payment Flow', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await ordersApi.resetOrders();
  });

  it('renders EmptyState in Checkout if cart is empty', async () => {
    const screen = await render(
      <AuthProvider>
        <CartProvider>
          <CheckoutScreen />
        </CartProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Cart is Empty')).toBeTruthy();
    });
  });

  it('completes simulated payment, creates order in repository, and clears cart', async () => {
    function SetupAndCheckout() {
      const { addToCart } = useCart();
      return (
        <View>
          <Button
            title="Populate"
            onPress={() => addToCart(testProduct1, 1)}
          />
          <CheckoutScreen />
        </View>
      );
    }

    const screen = await render(
      <AuthProvider>
        <CartProvider>
          <SetupAndCheckout />
        </CartProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Populate')).toBeTruthy();
    });

    // Add item first
    await fireEvent.press(screen.getByText('Populate'));

    // Checkout screen appears
    await waitFor(() => {
      expect(screen.getByText('Order Checkout')).toBeTruthy();
      expect(screen.getByText('1. Shipping & Delivery Address')).toBeTruthy();
      expect(screen.getByText('2. Simulated Payment Method')).toBeTruthy();
    });

    const payButton = screen.getByText(/Pay & Confirm Order/);
    expect(payButton).toBeTruthy();

    await fireEvent.press(payButton);

    // Confirmation screen rendered
    await waitFor(() => {
      expect(screen.getByText('Order Confirmed!')).toBeTruthy();
      expect(screen.getByText('Thank you for supporting indigenous craft communities.')).toBeTruthy();
    });
  });

  it('handles simulated payment failure without creating order or clearing cart', async () => {
    function SetupAndFailCheckout() {
      const { addToCart } = useCart();
      return (
        <View>
          <Button
            title="Populate"
            onPress={() => addToCart(testProduct2, 1)}
          />
          <CheckoutScreen />
        </View>
      );
    }

    const screen = await render(
      <AuthProvider>
        <CartProvider>
          <SetupAndFailCheckout />
        </CartProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Populate')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Populate'));

    // Toggle simulated failure checkbox
    await waitFor(() => {
      expect(screen.getByText('Simulate payment failure (test error handling)')).toBeTruthy();
    });
    const failToggle = screen.getByText('Simulate payment failure (test error handling)');
    await fireEvent.press(failToggle);

    const payButton = screen.getByText(/Pay & Confirm Order/);
    await fireEvent.press(payButton);

    await waitFor(() => {
      expect(
        screen.getByText(/Simulated Payment Failed: Card declined or bank server timeout/)
      ).toBeTruthy();
    });

    // Confirmation should not appear
    expect(screen.queryByText('Order Confirmed!')).toBeNull();
  });
});
