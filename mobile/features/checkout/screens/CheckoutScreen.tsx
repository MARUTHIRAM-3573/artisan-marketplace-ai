import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { ordersApi } from '@/features/orders/services/ordersApi';
import { useAuth } from '@/state/auth/AuthContext';
import { useCart } from '@/state/cart/CartContext';
import type { Order } from '@/types/order';

type PaymentMethod = 'UPI' | 'Card' | 'COD';

export function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();

  // Shipping Form State
  const [fullName, setFullName] = useState(user?.name ?? 'Aarav Sharma');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [street, setStreet] = useState('Flat 402, Lotus Greens, Sector 45');
  const [city, setCity] = useState('Noida');
  const [stateName, setStateName] = useState('Uttar Pradesh');
  const [postalCode, setPostalCode] = useState('201301');

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [simulatedFailure, setSimulatedFailure] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Success State
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  if (createdOrder) {
    return (
      <Screen>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.confirmationHeader}>
            <View style={styles.successIconBadge}>
              <Text style={styles.successCheckmark}>✓</Text>
            </View>
            <Text style={styles.confirmationTitle}>Order Confirmed!</Text>
            <Text style={styles.confirmationSubtitle}>
              Thank you for supporting indigenous craft communities.
            </Text>
          </View>

          <Card>
            <View style={styles.orderSummaryMeta}>
              <View>
                <Text style={styles.orderMetaLabel}>Order Reference</Text>
                <Text style={styles.orderMetaId}>#{createdOrder.id}</Text>
              </View>
              <Badge label="Confirmed" />
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionHeader}>Delivery Address</Text>
            <Text style={styles.addressName}>{createdOrder.buyerName}</Text>
            <Text style={styles.addressLine}>{createdOrder.deliveryAddress}</Text>
            <Text style={styles.addressPhone}>
              Phone: {createdOrder.buyerContact}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.sectionHeader}>Order Items</Text>
            {createdOrder.items.map((it, idx) => (
              <View key={idx} style={styles.orderItemRow}>
                <Text style={styles.orderItemTitle} numberOfLines={1}>
                  {it.quantity}x {it.productTitle.en}
                </Text>
                <Text style={styles.orderItemPrice}>
                  ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                </Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Paid ({createdOrder.paymentMethod})</Text>
              <Text style={styles.totalValue}>
                ₹{createdOrder.total.toLocaleString('en-IN')}
              </Text>
            </View>
          </Card>

          <View style={styles.postOrderActions}>
            <Button
              title="View in My Orders"
              onPress={() => router.push(`/(buyer)/orders/${createdOrder.id}` as any)}
            />
            <Button
              title="Continue Shopping"
              onPress={() => router.push('/(buyer)/home' as any)}
            />
          </View>
        </ScrollView>
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen>
        <View style={styles.emptyContainer}>
          <EmptyState
            title="Cart is Empty"
            message="Please add items to your cart before proceeding to checkout."
            actionLabel="Browse Marketplace"
            onAction={() => router.push('/(buyer)/home' as any)}
          />
        </View>
      </Screen>
    );
  }

  const handlePlaceOrder = async () => {
    if (!fullName.trim() || !street.trim() || !city.trim() || !postalCode.trim()) {
      setPaymentError('Please fill in all delivery address details.');
      return;
    }

    setPaymentError(null);
    setIsProcessing(true);

    try {
      // Simulate payment processing latency
      await new Promise((res) => setTimeout(res, 800));

      if (simulatedFailure) {
        setPaymentError(
          'Simulated Payment Failed: Card declined or bank server timeout. Cart contents are preserved.'
        );
        setIsProcessing(false);
        return;
      }

      const fullDeliveryAddress = `${street.trim()}, ${city.trim()}, ${stateName.trim()} - ${postalCode.trim()}`;

      // 1. Create order in prototype data repository
      const order = await ordersApi.createOrder({
        userId: user?.id ?? 'user-buyer-1',
        buyerName: fullName.trim(),
        buyerContact: phone.trim(),
        deliveryAddress: fullDeliveryAddress,
        items: items.map((it) => ({
          productId: it.product.id,
          productTitle: it.product.title,
          price: it.product.price,
          quantity: it.quantity,
          category: it.product.category,
          artisanName: it.product.artisanName,
        })),
        subtotal,
        total: subtotal,
        paymentMethod,
      });

      // 2. Clear cart only AFTER successful order creation
      await clearCart();
      setCreatedOrder(order);
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : 'Checkout encountered an error.'
      );
    } finally {
      setIsProcessing(false);
    }
  };


  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Button title="← Cart" onPress={() => router.back()} />
          <Badge label="Secure Checkout" />
        </View>

        <Text style={styles.title}>Order Checkout</Text>
        <Text style={styles.subtitle}>
          Review shipping address and complete simulated payment.
        </Text>

        {paymentError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{paymentError}</Text>
          </View>
        )}

        {/* Shipping Address Form */}
        <Card>
          <Text style={styles.cardHeader}>1. Shipping & Delivery Address</Text>

          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Recipient's Name"
            placeholderTextColor="#999"
          />

          <Text style={styles.inputLabel}>Contact Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            keyboardType="phone-pad"
            placeholderTextColor="#999"
          />

          <Text style={styles.inputLabel}>Street / Building / Area</Text>
          <TextInput
            style={styles.input}
            value={street}
            onChangeText={setStreet}
            placeholder="Flat 402, Lotus Greens..."
            placeholderTextColor="#999"
          />

          <View style={styles.formRow}>
            <View style={styles.flexField}>
              <Text style={styles.inputLabel}>City</Text>
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="City"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.flexField}>
              <Text style={styles.inputLabel}>PIN Code</Text>
              <TextInput
                style={styles.input}
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="201301"
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
            </View>
          </View>
        </Card>

        {/* Simulated Payment Selector */}
        <Card>
          <Text style={styles.cardHeader}>2. Simulated Payment Method</Text>
          <Text style={styles.paymentNote}>
            (Prototype mode: No real charges or payment gateways are used)
          </Text>

          <View style={styles.paymentOptions}>
            {(['UPI', 'Card', 'COD'] as PaymentMethod[]).map((method) => (
              <Pressable
                key={method}
                accessibilityRole="button"
                style={[
                  styles.paymentChip,
                  paymentMethod === method && styles.paymentChipActive,
                ]}
                onPress={() => setPaymentMethod(method)}
              >
                <Text
                  style={[
                    styles.paymentChipText,
                    paymentMethod === method && styles.paymentChipTextActive,
                  ]}
                >
                  {method === 'UPI' && '⚡ UPI'}
                  {method === 'Card' && '💳 Card'}
                  {method === 'COD' && '💵 Cash on Delivery'}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Simulated Payment Failure Toggle for QA */}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="Simulate payment failure (test error handling)"
            accessibilityState={{ checked: simulatedFailure }}
            style={styles.simulateToggleRow}
            onPress={() => setSimulatedFailure((prev) => !prev)}
          >
            <View
              style={[
                styles.simulateCheckbox,
                simulatedFailure && styles.simulateCheckboxActive,
              ]}
            >
              <Text style={styles.simulateCheckboxTick}>
                {simulatedFailure ? '✓' : ''}
              </Text>
            </View>
            <Text style={styles.simulateLabel}>
              Simulate payment failure (test error handling)
            </Text>
          </Pressable>
        </Card>

        {/* Order Summary */}
        <Card>
          <Text style={styles.cardHeader}>3. Order Summary</Text>
          {items.map((it) => (
            <View key={it.product.id} style={styles.summaryItemRow}>
              <Text style={styles.summaryItemName} numberOfLines={1}>
                {it.quantity}x {it.product.title.en}
              </Text>
              <Text style={styles.summaryItemAmount}>
                ₹{(it.product.price * it.quantity).toLocaleString('en-IN')}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Grand Total</Text>
            <Text style={styles.totalValue}>
              ₹{subtotal.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.submitContainer}>
            {isProcessing ? (
              <View style={styles.processingRow}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.processingText}>Processing simulated payment…</Text>
              </View>
            ) : (
              <Button
                title={`Pay & Confirm Order • ₹${subtotal.toLocaleString('en-IN')}`}
                onPress={handlePlaceOrder}
              />
            )}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: '#FDE8E8',
    padding: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F8B4B4',
  },
  errorText: {
    color: '#C81E1E',
    fontSize: 13,
    fontWeight: '600',
  },
  cardHeader: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  inputLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: 6,
  },
  input: {
    backgroundColor: '#FAF8F4',
    borderWidth: 1,
    borderColor: '#E6E0D2',
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  formRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexField: {
    flex: 1,
  },
  paymentNote: {
    color: colors.mutedText,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  paymentOptions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  paymentChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentChipActive: {
    backgroundColor: colors.primary,
  },
  paymentChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  paymentChipTextActive: {
    color: colors.primaryText,
  },
  simulateToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  simulateCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.mutedText,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simulateCheckboxActive: {
    backgroundColor: '#C81E1E',
    borderColor: '#C81E1E',
  },
  simulateCheckboxTick: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  simulateLabel: {
    color: colors.mutedText,
    fontSize: 12,
  },
  summaryItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryItemName: {
    color: colors.text,
    fontSize: 14,
    flex: 1,
  },
  summaryItemAmount: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E6E0D2',
    marginVertical: spacing.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  totalLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  totalValue: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  submitContainer: {
    marginTop: spacing.md,
  },
  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  processingText: {
    color: colors.mutedText,
    fontSize: 14,
  },
  confirmationHeader: {
    alignItems: 'center',
    gap: spacing.xs,
    marginVertical: spacing.sm,
  },
  successIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EAF7EE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1F7A3E',
  },
  successCheckmark: {
    color: '#1F7A3E',
    fontSize: 32,
    fontWeight: '700',
  },
  confirmationTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  confirmationSubtitle: {
    color: colors.mutedText,
    fontSize: 14,
    textAlign: 'center',
  },
  orderSummaryMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderMetaLabel: {
    color: colors.mutedText,
    fontSize: 12,
  },
  orderMetaId: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionHeader: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  addressName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  addressLine: {
    color: colors.mutedText,
    fontSize: 13,
  },
  addressPhone: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  orderItemTitle: {
    color: colors.text,
    fontSize: 14,
    flex: 1,
  },
  orderItemPrice: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  postOrderActions: {
    gap: spacing.sm,
  },
});

