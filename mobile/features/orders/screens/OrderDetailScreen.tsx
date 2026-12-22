import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useOrderDetail } from '../hooks/useOrders';
import type { OrderStatus } from '@/types/order';

function getStatusBadgeStyle(status: OrderStatus) {
  switch (status) {
    case 'placed':
    case 'confirmed':
      return { bg: '#EBF5FF', color: '#1E429F', label: 'Order Confirmed' };
    case 'dispatched':
      return { bg: '#FEF08A', color: '#713F12', label: 'Dispatched' };
    case 'delivered':
      return { bg: '#DEF7EC', color: '#03543F', label: 'Delivered' };
    case 'cancelled':
      return { bg: '#FDE8E8', color: '#9B1C1C', label: 'Cancelled' };
    default:
      return { bg: '#F3EFE6', color: colors.text, label: status };
  }
}

export function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { order, loading, error, refresh } = useOrderDetail(id || '');

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading order details…" />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.centerContainer}>
          <ErrorState message={error} onRetry={() => void refresh()} />
        </View>
      </Screen>
    );
  }

  if (!order) {
    return (
      <Screen>
        <View style={styles.centerContainer}>
          <EmptyState
            title="Order Not Found"
            message={`We could not locate an order with ID "${id}". Please check your order history.`}
            actionLabel="Back to Orders"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const badge = getStatusBadgeStyle(order.status);
  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topNav}>
          <Button title="← Back to Orders" onPress={() => router.back()} />
          <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusPillText, { color: badge.color }]}>
              {badge.label}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>Order #{order.id}</Text>
        <Text style={styles.dateSubtitle}>Placed on {formattedDate}</Text>

        {/* Line Items Card */}
        <Card>
          <Text style={styles.cardHeader}>Purchased Creations</Text>
          {order.items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.itemMain}>
                <Text style={styles.itemTitle}>{item.productTitle.en}</Text>
                {item.artisanName && (
                  <Text style={styles.artisanSub}>By {item.artisanName}</Text>
                )}
                <Text style={styles.itemQtyPrice}>
                  Qty: {item.quantity} × ₹{item.price.toLocaleString('en-IN')}
                </Text>
              </View>

              <Text style={styles.itemSubtotal}>
                ₹{(item.price * item.quantity).toLocaleString('en-IN')}
              </Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping</Text>
            <Text style={styles.freeShipping}>FREE</Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Paid</Text>
            <Text style={styles.totalValue}>
              ₹{order.total.toLocaleString('en-IN')}
            </Text>
          </View>
        </Card>

        {/* Delivery Address Card */}
        <Card>
          <Text style={styles.cardHeader}>Delivery Information</Text>
          <Text style={styles.addressName}>{order.buyerName}</Text>
          <Text style={styles.addressText}>{order.deliveryAddress}</Text>
          <Text style={styles.phoneText}>
            Contact: {order.buyerContact}
          </Text>
        </Card>


        {/* Payment Summary Card */}
        <Card>
          <Text style={styles.cardHeader}>Payment Details</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Payment Method</Text>
            <Text style={styles.paymentMethodVal}>{order.paymentMethod}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Payment Status</Text>
            <Text style={styles.paymentSuccess}>Completed (Simulated)</Text>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  container: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  dateSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: -4,
  },
  cardHeader: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
  },
  itemMain: {
    flex: 1,
    marginRight: spacing.sm,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  artisanSub: {
    color: colors.mutedText,
    fontSize: 12,
    marginTop: 1,
  },
  itemQtyPrice: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  itemSubtotal: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E6E0D2',
    marginVertical: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  summaryLabel: {
    color: colors.mutedText,
    fontSize: 14,
  },
  freeShipping: {
    color: '#1F7A3E',
    fontSize: 14,
    fontWeight: '700',
  },
  paymentMethodVal: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  paymentSuccess: {
    color: '#1F7A3E',
    fontSize: 14,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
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
  addressName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  addressText: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  phoneText: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 4,
  },
});

