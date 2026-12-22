import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useOrders } from '../hooks/useOrders';
import { useAuth } from '@/state/auth/AuthContext';
import type { OrderStatus } from '@/types/order';

function getStatusBadgeStyle(status: OrderStatus) {
  switch (status) {
    case 'placed':
    case 'confirmed':
      return { bg: '#EBF5FF', color: '#1E429F', label: 'Confirmed' };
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

export function BuyerOrdersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { orders, loading, error, refresh } = useOrders(user?.id);

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading your orders…" />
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

  if (orders.length === 0) {
    return (
      <Screen>
        <View style={styles.centerContainer}>
          <EmptyState
            title="No Orders Yet"
            message="You haven't placed any orders yet. Explore our handcrafted creations and support local artisans!"
            actionLabel="Discover Marketplace"
            onAction={() => router.push('/(buyer)/home' as any)}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Badge label="Buyer Orders" />
        <Text style={styles.title}>My Orders</Text>
        <Text style={styles.subtitle}>
          Track delivery timelines and review your purchase history.
        </Text>

        <View style={styles.ordersList}>
          {orders.map((order) => {
            const badge = getStatusBadgeStyle(order.status);
            const formattedDate = new Date(order.createdAt).toLocaleDateString(
              'en-IN',
              {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }
            );

            return (
              <Card key={order.id}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderIdText}>#{order.id}</Text>
                    <Text style={styles.orderDateText}>Placed on {formattedDate}</Text>
                  </View>
                  <View
                    style={[styles.statusPill, { backgroundColor: badge.bg }]}
                  >
                    <Text style={[styles.statusPillText, { color: badge.color }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Items Summary */}
                <View style={styles.itemsSummary}>
                  {order.items.map((item, idx) => (
                    <Text key={idx} style={styles.itemSummaryText} numberOfLines={1}>
                      • {item.quantity}x {item.productTitle.en}
                    </Text>
                  ))}
                </View>

                <View style={styles.orderFooter}>
                  <View>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalAmount}>
                      ₹{order.total.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <Button
                    title="View Details →"
                    onPress={() =>
                      router.push(`/(buyer)/orders/${order.id}` as any)
                    }
                  />
                </View>
              </Card>
            );
          })}
        </View>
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
  ordersList: {
    gap: spacing.sm,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderIdText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  orderDateText: {
    color: colors.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E6E0D2',
    marginVertical: spacing.sm,
  },
  itemsSummary: {
    gap: 4,
    marginBottom: spacing.sm,
  },
  itemSummaryText: {
    color: colors.text,
    fontSize: 14,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  totalLabel: {
    color: colors.mutedText,
    fontSize: 12,
  },
  totalAmount: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
});

