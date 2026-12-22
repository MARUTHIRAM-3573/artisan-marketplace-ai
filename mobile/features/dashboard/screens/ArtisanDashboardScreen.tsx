import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/state/auth/AuthContext';
import { useArtisanDashboard } from '../hooks/useArtisanDashboard';

export function ArtisanDashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, loading, error, refresh } = useArtisanDashboard(
    user?.name ?? 'Kamla Devi'
  );

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading your studio dashboard…" />
      </Screen>
    );
  }

  if (error || !data) {
    return (
      <Screen>
        <View style={styles.centerContainer}>
          <ErrorState
            message={error || 'Could not load studio data.'}
            onRetry={() => void refresh()}
          />
        </View>
      </Screen>
    );
  }

  const { metrics, recentOrders, products } = data;

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Badge label="Artisan Studio" />
        <Text style={styles.title}>Namaste, {user?.name ?? 'Artisan'}!</Text>
        <Text style={styles.subtitle}>
          Here is your handcrafted craft sales, catalog, and order overview.
        </Text>

        {/* Studio Metrics Grid */}
        <View style={styles.metricsGrid}>
          <Card style={styles.metricCard}>
            <Text style={styles.metricNumber}>
              ₹{metrics.totalRevenue.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.metricLabel}>Total Sales</Text>
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricNumber}>{metrics.totalOrders}</Text>
            <Text style={styles.metricLabel}>Total Orders</Text>
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricNumber}>{metrics.pendingOrders}</Text>
            <Text style={styles.metricLabel}>Active Orders</Text>
          </Card>

          <Card style={styles.metricCard}>
            <Text style={styles.metricNumber}>{metrics.totalProducts}</Text>
            <Text style={styles.metricLabel}>Catalog Items</Text>
          </Card>
        </View>

        {/* Quick Actions */}
        <Card>
          <Text style={styles.cardHeader}>Quick Studio Actions</Text>
          <View style={styles.buttonStack}>
            <Button
              title="✨ Create New Product"
              onPress={() => router.push('/(artisan)/create' as any)}
            />
            <Button
              title="Manage Products Catalog"
              onPress={() => router.push('/(artisan)/products' as any)}
            />
            <Button
              title="View All Received Orders"
              onPress={() => router.push('/(artisan)/orders' as any)}
            />
          </View>
        </Card>

        {/* Recent Orders Overview */}
        <Card>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.cardHeader}>Recent Received Orders</Text>
            <Button
              title="View All →"
              onPress={() => router.push('/(artisan)/orders' as any)}
            />
          </View>

          {recentOrders.length === 0 ? (
            <Text style={styles.emptyNote}>No orders received yet.</Text>
          ) : (
            recentOrders.map((ord) => (
              <View key={ord.id} style={styles.orderSnippet}>
                <View style={styles.orderSnippetHeader}>
                  <Text style={styles.orderSnippetId}>#{ord.id}</Text>
                  <Text style={styles.orderSnippetStatus}>
                    {ord.status.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.orderSnippetBuyer}>Buyer: {ord.buyerName}</Text>
                <Text style={styles.orderSnippetTotal}>
                  ₹{ord.total.toLocaleString('en-IN')} • {ord.items.length} items
                </Text>

              </View>
            ))
          )}
        </Card>

        {/* Active Products Snapshot */}
        <Card>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.cardHeader}>Published Catalog ({products.length})</Text>
            <Button
              title="View All →"
              onPress={() => router.push('/(artisan)/products' as any)}
            />
          </View>

          {products.map((p) => (
            <View key={p.id} style={styles.productSnippet}>
              <View style={styles.productSnippetInfo}>
                <Text style={styles.productSnippetTitle}>{p.title.en}</Text>
                <Text style={styles.productSnippetCat}>
                  {p.category} • {p.inStock ? 'In Stock' : 'Out of stock'}
                </Text>
              </View>
              <Text style={styles.productSnippetPrice}>
                ₹{p.price.toLocaleString('en-IN')}
              </Text>
            </View>
          ))}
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
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    padding: spacing.md,
    alignItems: 'center',
  },
  metricNumber: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  metricLabel: {
    color: colors.mutedText,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  cardHeader: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  buttonStack: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  emptyNote: {
    color: colors.mutedText,
    fontSize: 14,
    paddingVertical: spacing.xs,
  },
  orderSnippet: {
    borderTopWidth: 1,
    borderTopColor: '#E6E0D2',
    paddingVertical: spacing.xs,
  },
  orderSnippetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderSnippetId: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  orderSnippetStatus: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  orderSnippetBuyer: {
    color: colors.mutedText,
    fontSize: 13,
  },
  orderSnippetTotal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  productSnippet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E6E0D2',
    paddingVertical: spacing.xs,
  },
  productSnippetInfo: {
    flex: 1,
  },
  productSnippetTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  productSnippetCat: {
    color: colors.mutedText,
    fontSize: 12,
  },
  productSnippetPrice: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});

