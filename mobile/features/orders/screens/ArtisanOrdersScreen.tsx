import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { dashboardApi } from '@/features/dashboard/services/dashboardApi';
import { useAuth } from '@/state/auth/AuthContext';
import type { Order, OrderStatus } from '@/types/order';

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

export function ArtisanOrdersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        setLoading(true);
        const data = await dashboardApi.getArtisanOrders(user?.name ?? 'Kamla Devi');
        setOrders(data);
      } finally {
        setLoading(false);
      }
    }
    void loadOrders();
  }, [user?.name]);

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading received craft orders…" />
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
        <Badge label="Artisan Studio" />
        <Text style={styles.title}>Received Orders</Text>
        <Text style={styles.subtitle}>
          Incoming purchase orders requiring fulfillment by {user?.name ?? 'Artisan'}.
        </Text>

        {orders.length === 0 ? (
          <EmptyState
            title="No Orders Received"
            message="Incoming orders from buyers across India will appear here."
            actionLabel="View Dashboard"
            onAction={() => router.push('/(artisan)/dashboard' as any)}
          />
        ) : (
          <View style={styles.ordersList}>
            {orders.map((ord) => {
              const badge = getStatusBadgeStyle(ord.status);
              const formattedDate = new Date(ord.createdAt).toLocaleDateString(
                'en-IN',
                {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }
              );

              return (
                <Card key={ord.id}>
                  <View style={styles.orderHeader}>
                    <View>
                      <Text style={styles.orderIdText}>#{ord.id}</Text>
                      <Text style={styles.orderDateText}>{formattedDate}</Text>
                    </View>
                    <View
                      style={[styles.statusPill, { backgroundColor: badge.bg }]}
                    >
                      <Text
                        style={[styles.statusPillText, { color: badge.color }]}
                      >
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <Text style={styles.sectionHeader}>Customer Details</Text>
                  <Text style={styles.buyerNameText}>{ord.buyerName}</Text>
                  <Text style={styles.buyerAddressText}>
                    📍 {ord.deliveryAddress}
                  </Text>

                  <View style={styles.divider} />

                  <Text style={styles.sectionHeader}>Purchased Items</Text>
                  {ord.items.map((it, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {it.quantity}x {it.productTitle.en}
                      </Text>
                      <Text style={styles.itemPrice}>
                        ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  ))}

                  <View style={styles.divider} />

                  <View style={styles.footerRow}>
                    <View>
                      <Text style={styles.totalLabel}>Total Order Value</Text>
                      <Text style={styles.totalValue}>
                        ₹{ord.total.toLocaleString('en-IN')}
                      </Text>
                    </View>

                    <Badge label={`Paid via ${ord.paymentMethod}`} />
                  </View>
                </Card>
              );
            })}
          </View>
        )}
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
  title: {
    color: colors.text,
    fontSize: 26,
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
  sectionHeader: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  buyerNameText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  buyerAddressText: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 14,
    flex: 1,
  },
  itemPrice: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  totalLabel: {
    color: colors.mutedText,
    fontSize: 12,
  },
  totalValue: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
});

