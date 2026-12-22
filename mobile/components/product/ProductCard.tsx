import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { colors, spacing } from '@/constants/theme';
import type { Product, SupportedLanguage } from '@/types/product';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  lang?: SupportedLanguage;
  onPress?: (product: Product) => void;
}

export function ProductCard({ product, lang = 'en', onPress }: ProductCardProps) {
  const title = product.title[lang] || product.title.en;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${title}`}
      onPress={() => onPress?.(product)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ProductImage uri={product.imageUrl} category={product.category} aspectRatio={1.1} />

      <View style={styles.content}>
        <View style={styles.badgeRow}>
          <Badge label={product.category} />
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>

        <Text style={styles.artisan} numberOfLines={1}>
          By {product.artisanName}
          {product.artisanLocation ? ` • ${product.artisanLocation}` : ''}
        </Text>

        <Text style={styles.price}>₹{product.price.toLocaleString('en-IN')}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  content: {
    padding: spacing.sm,
    gap: 4,
  },
  badgeRow: {
    marginBottom: 2,
    alignSelf: 'flex-start',
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  artisan: {
    color: colors.mutedText,
    fontSize: 12,
  },
  price: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
});
