import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { marketplaceApi } from '@/features/marketplace/services/marketplaceApi';
import type { Product } from '@/types/product';

export function ProductEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProduct() {
      if (!id) return;
      try {
        setLoading(true);
        const data = await marketplaceApi.getProductById(id);
        setProduct(data);
      } finally {
        setLoading(false);
      }
    }
    void loadProduct();
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading catalog item…" />
      </Screen>
    );
  }

  if (!product) {
    return (
      <Screen>
        <View style={styles.centerContainer}>
          <EmptyState
            title="Product Not Found"
            message={`Product #${id} is not in your current catalog.`}
            actionLabel="Back to Products"
            onAction={() => router.back()}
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
        <View style={styles.header}>
          <Button title="← Back" onPress={() => router.back()} />
          <Badge label="Catalog Inspection" />
        </View>

        <Text style={styles.title}>{product.title.en}</Text>
        <Text style={styles.subtitle}>{product.title.hi}</Text>

        <ProductImage
          uri={product.imageUrl}
          category={product.category}
          aspectRatio={1.2}
          style={styles.heroImage}
        />

        {/* Pricing & Stock Card */}
        <Card>
          <Text style={styles.cardHeader}>Pricing & Inventory</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Selling Price</Text>
            <Text style={styles.priceVal}>
              ₹{product.price.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Stock Status</Text>
            <Text style={styles.stockVal}>
              {product.inStock ? 'Active / In Stock' : 'Out of Stock'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Category</Text>
            <Text style={styles.catVal}>{product.category.toUpperCase()}</Text>
          </View>
        </Card>

        {/* Description Card */}
        <Card>
          <Text style={styles.cardHeader}>Product Description (English)</Text>
          <Text style={styles.descText}>{product.description.en}</Text>

          <View style={styles.divider} />

          <Text style={styles.cardHeader}>Product Description (हिन्दी)</Text>
          <Text style={styles.descText}>{product.description.hi}</Text>
        </Card>

        {/* Materials */}
        {product.materials && product.materials.length > 0 && (
          <Card>
            <Text style={styles.cardHeader}>Craft Materials</Text>
            <View style={styles.materialsList}>
              {product.materials.map((mat, idx) => (
                <View key={idx} style={styles.chip}>
                  <Text style={styles.chipText}>{mat}</Text>
                </View>
              ))}
            </View>
          </Card>
        )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 15,
    marginTop: -4,
  },
  heroImage: {
    borderRadius: 14,
  },
  cardHeader: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    color: colors.mutedText,
    fontSize: 14,
  },
  priceVal: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  stockVal: {
    color: '#1F7A3E',
    fontSize: 14,
    fontWeight: '700',
  },
  catVal: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  descText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: '#E6E0D2',
    marginVertical: spacing.sm,
  },
  materialsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  chip: {
    backgroundColor: colors.badge,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});

