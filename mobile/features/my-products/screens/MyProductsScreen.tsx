import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { dashboardApi } from '@/features/dashboard/services/dashboardApi';
import { useAuth } from '@/state/auth/AuthContext';
import type { Product } from '@/types/product';

export function MyProductsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        const data = await dashboardApi.getArtisanProducts(user?.name ?? 'Kamla Devi');
        setProducts(data);
      } finally {
        setLoading(false);
      }
    }
    void loadProducts();
  }, [user?.name]);

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading your handcrafted inventory…" />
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
        <View style={styles.header}>
          <Button title="← Dashboard" onPress={() => router.back()} />
          <Badge label="Catalog Management" />
        </View>

        <Text style={styles.title}>My Craft Products</Text>
        <Text style={styles.subtitle}>
          Active catalog listings crafted and managed by {user?.name ?? 'Artisan'}.
        </Text>

        {products.length === 0 ? (
          <EmptyState
            title="No Products in Catalog"
            message="Start listing your artisanal goods to reach buyers nationwide."
            actionLabel="Add Product"
            onAction={() => router.push('/(artisan)/create' as any)}
          />
        ) : (
          <View style={styles.productsList}>
            {products.map((p) => (
              <Card key={p.id}>
                <View style={styles.productRow}>
                  <ProductImage
                    uri={p.imageUrl}
                    category={p.category}
                    aspectRatio={1}
                    style={styles.thumb}
                  />

                  <View style={styles.productInfo}>
                    <View style={styles.badgeRow}>
                      <Badge label={p.category} />
                      <Badge label={p.inStock ? 'In Stock' : 'Out of Stock'} />
                    </View>

                    <Text style={styles.productTitle} numberOfLines={2}>
                      {p.title.en}
                    </Text>

                    <Text style={styles.price}>
                      ₹{p.price.toLocaleString('en-IN')}
                    </Text>

                    {p.materials && (
                      <Text style={styles.materialsText} numberOfLines={1}>
                        Crafted from {p.materials.join(', ')}
                      </Text>
                    )}

                    <View style={styles.cardActionRow}>
                      <Button
                        title="View Details →"
                        onPress={() =>
                          router.push(`/(artisan)/products/${p.id}` as any)
                        }
                      />
                    </View>
                  </View>
                </View>
              </Card>
            ))}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  productsList: {
    gap: spacing.sm,
  },
  productRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumb: {
    width: 90,
    height: 90,
    borderRadius: 10,
  },
  productInfo: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  productTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  price: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  materialsText: {
    color: colors.mutedText,
    fontSize: 12,
  },
  cardActionRow: {
    marginTop: 4,
    alignSelf: 'flex-start',
  },
});

