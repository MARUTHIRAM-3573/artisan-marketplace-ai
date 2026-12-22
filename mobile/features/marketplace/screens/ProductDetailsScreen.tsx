import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useCart } from '@/state/cart/CartContext';
import { useProductDetails } from '../hooks/useMarketplace';

export function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addToCart, getItemQuantity } = useCart();
  const { product, loading, error, notFound, lang, setLang, refresh } =
    useProductDetails(id || '');

  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Loading handcrafted product details…" />
      </Screen>
    );
  }

  if (notFound || !product) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <EmptyState
            title="Product Not Found"
            message={`We could not find a product with ID "${id}". It may have been removed or does not exist.`}
            actionLabel="Return to Marketplace"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <ErrorState message={error} onRetry={() => void refresh()} />
        </View>
      </Screen>
    );
  }

  const title = product.title[lang] || product.title.en;
  const description = product.description[lang] || product.description.en;
  const currentInCart = getItemQuantity(product.id);

  const handleAddToCart = () => {
    addToCart(product, selectedQuantity);
    setAddedNotice(true);
    setTimeout(() => {
      setAddedNotice(false);
    }, 2500);
  };

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Navigation & Language Switcher */}
        <View style={styles.topNav}>
          <Button
            title="← Back"
            onPress={() => router.back()}
          />

          <View style={styles.langToggleContainer}>
            <Pressable
              accessibilityRole="button"
              style={[styles.langButton, lang === 'en' && styles.langButtonActive]}
              onPress={() => setLang('en')}
            >
              <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
                EN
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={[styles.langButton, lang === 'hi' && styles.langButtonActive]}
              onPress={() => setLang('hi')}
            >
              <Text style={[styles.langText, lang === 'hi' && styles.langTextActive]}>
                हिन्दी
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Hero Product Image */}
        <ProductImage
          uri={product.imageUrl}
          category={product.category}
          aspectRatio={1.2}
          style={styles.heroImage}
        />

        {/* Title, Category & Price */}
        <View style={styles.mainInfo}>
          <View style={styles.metaRow}>
            <Badge label={product.category} />
            {product.inStock && (
              <Badge label={lang === 'hi' ? 'उपलब्ध' : 'In Stock'} />
            )}
          </View>

          <Text style={styles.productTitle}>{title}</Text>

          <Text style={styles.price}>
            ₹{product.price.toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Add to Cart Card */}
        <Card>
          <Text style={styles.cardHeader}>
            {lang === 'hi' ? 'कार्ट में जोड़ें' : 'Purchase Artisan Craft'}
          </Text>

          <View style={styles.quantityRow}>
            <Text style={styles.quantityLabel}>
              {lang === 'hi' ? 'मात्रा:' : 'Quantity:'}
            </Text>
            <View style={styles.quantityControls}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease quantity"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[
                  styles.qtyButton,
                  selectedQuantity <= 1 && styles.qtyButtonDisabled,
                ]}
                onPress={() =>
                  setSelectedQuantity((prev) => Math.max(1, prev - 1))
                }
                disabled={selectedQuantity <= 1}
              >
                <Text style={styles.qtyButtonText}>−</Text>
              </Pressable>
              <Text style={styles.qtyDisplay}>{selectedQuantity}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase quantity"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[
                  styles.qtyButton,
                  selectedQuantity >= 10 && styles.qtyButtonDisabled,
                ]}
                onPress={() =>
                  setSelectedQuantity((prev) => Math.min(10, prev + 1))
                }
                disabled={selectedQuantity >= 10}
              >
                <Text style={styles.qtyButtonText}>+</Text>
              </Pressable>
            </View>
          </View>

          {currentInCart > 0 && (
            <Text style={styles.inCartNote}>
              {lang === 'hi'
                ? `(वर्तमान में कार्ट में: ${currentInCart})`
                : `(${currentInCart} already in your cart)`}
            </Text>
          )}

          <Button
            title={
              lang === 'hi'
                ? `कार्ट में जोड़ें • ₹${(product.price * selectedQuantity).toLocaleString('en-IN')}`
                : `Add to Cart • ₹${(product.price * selectedQuantity).toLocaleString('en-IN')}`
            }
            onPress={handleAddToCart}
          />

          {addedNotice && (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>
                ✓ {lang === 'hi' ? 'कार्ट में जोड़ा गया!' : 'Added to cart successfully!'}
              </Text>
              <Pressable onPress={() => router.push('/(buyer)/cart' as any)}>
                <Text style={styles.viewCartLink}>
                  {lang === 'hi' ? 'कार्ट देखें →' : 'View Cart →'}
                </Text>
              </Pressable>
            </View>
          )}
        </Card>

        {/* Artisan Maker Profile Card */}
        <Card>
          <Text style={styles.cardHeader}>
            {lang === 'hi' ? 'कारीगर की जानकारी' : 'Artisan Craftsperson'}
          </Text>
          <Text style={styles.artisanName}>{product.artisanName}</Text>
          {product.artisanLocation && (
            <Text style={styles.artisanLocation}>📍 {product.artisanLocation}</Text>
          )}
          <Text style={styles.artisanNote}>
            {lang === 'hi'
              ? 'प्रत्येक खरीद सीधे स्थानीय कारीगरों और उनके परिवारों की आजीविका का समर्थन करती है।'
              : 'Every purchase directly supports sustainable rural livelihoods and heritage craft preservation.'}
          </Text>
        </Card>

        {/* Description */}
        <Card>
          <Text style={styles.cardHeader}>
            {lang === 'hi' ? 'विवरण' : 'About this Creation'}
          </Text>
          <Text style={styles.descriptionText}>{description}</Text>
        </Card>

        {/* Materials */}
        {product.materials && product.materials.length > 0 && (
          <Card>
            <Text style={styles.cardHeader}>
              {lang === 'hi' ? 'प्रयुक्त सामग्री' : 'Materials Used'}
            </Text>
            <View style={styles.materialsList}>
              {product.materials.map((mat, idx) => (
                <View key={idx} style={styles.materialChip}>
                  <Text style={styles.materialChipText}>{mat}</Text>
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
  container: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  langToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#EFEBE0',
    borderRadius: 8,
    padding: 2,
  },
  langButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  langButtonActive: {
    backgroundColor: colors.primary,
  },
  langText: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
  },
  langTextActive: {
    color: colors.primaryText,
  },
  heroImage: {
    borderRadius: 16,
  },
  mainInfo: {
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
  },
  productTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
  },
  price: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  cardHeader: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  quantityLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  qtyButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EAE6DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonDisabled: {
    opacity: 0.4,
  },
  qtyButtonText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  qtyDisplay: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    minWidth: 24,
    textAlign: 'center',
  },
  inCartNote: {
    color: colors.mutedText,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  noticeBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: '#EAF7EE',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noticeText: {
    color: '#1F7A3E',
    fontSize: 13,
    fontWeight: '600',
  },
  viewCartLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  artisanName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  artisanLocation: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
    marginBottom: spacing.xs,
  },
  artisanNote: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  descriptionText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  materialsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  materialChip: {
    backgroundColor: colors.badge,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  materialChipText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});

