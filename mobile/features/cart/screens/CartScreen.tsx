import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
 import { ProductImage } from '@/components/product/ProductImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useCart } from '@/state/cart/CartContext';

export function CartScreen() {
  const router = useRouter();
  const {
    items,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    totalQuantity,
  } = useCart();

  if (items.length === 0) {
    return (
      <Screen>
        <View style={styles.emptyContainer}>
          <EmptyState
            title="Your Cart is Empty"
            message="Discover one-of-a-kind treasures handcrafted by master artisans across India."
            actionLabel="Explore Marketplace"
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
        <View style={styles.headerRow}>
          <View>
            <Badge label="Buyer Navigation" />
            <Text style={styles.title}>Shopping Cart</Text>
            <Text style={styles.subtitle}>
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in your cart
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear cart"
            style={styles.clearButton}
            onPress={clearCart}
          >
            <Text style={styles.clearButtonText}>Clear All</Text>
          </Pressable>
        </View>

        {/* Item Cards */}
        <View style={styles.itemsList}>
          {items.map((item) => (
            <Card key={item.product.id}>
              <View style={styles.itemRow}>
                <ProductImage
                  uri={item.product.imageUrl}
                  category={item.product.category}
                  aspectRatio={1}
                  style={styles.itemThumb}
                />

                <View style={styles.itemDetails}>
                  <View style={styles.itemTitleRow}>
                    <Text style={styles.itemTitle} numberOfLines={2}>
                      {item.product.title.en}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.product.title.en} from cart`}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.removeButton}
                      onPress={() => removeFromCart(item.product.id)}
                    >
                      <Text style={styles.removeButtonText}>✕</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.artisanText}>
                    By {item.product.artisanName}
                  </Text>

                  <Text style={styles.unitPrice}>
                    ₹{item.product.price.toLocaleString('en-IN')}
                  </Text>

                  {/* Quantity & Item Subtotal Row */}
                  <View style={styles.itemBottomRow}>
                    <View style={styles.quantityControls}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Decrease quantity"
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.qtyBtn}
                        onPress={() =>
                          updateQuantity(item.product.id, item.quantity - 1)
                        }
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </Pressable>

                      <Text style={styles.qtyText}>{item.quantity}</Text>

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Increase quantity"
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={[
                          styles.qtyBtn,
                          item.quantity >= 10 && styles.qtyBtnDisabled,
                        ]}
                        onPress={() =>
                          updateQuantity(item.product.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= 10}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </Pressable>
                    </View>

                    <Text style={styles.itemTotal}>
                      ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Order Summary Card */}
        <Card>
          <Text style={styles.summaryTitle}>Price Details</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal ({totalQuantity} items)</Text>
            <Text style={styles.summaryValue}>
              ₹{subtotal.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Estimated Shipping</Text>
            <Text style={styles.freeShipping}>FREE</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>
              ₹{subtotal.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.actionContainer}>
            <Button
              title={`Proceed to Checkout • ₹${subtotal.toLocaleString('en-IN')}`}
              onPress={() => router.push('/(buyer)/checkout' as any)}
            />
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  container: {
    paddingBottom: spacing.xl,
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    marginTop: 2,
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    marginTop: 2,
  },
  clearButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F3EFE6',
    borderRadius: 8,
    marginTop: 8,
  },
  clearButtonText: {
    color: colors.mutedText,
    fontSize: 13,
    fontWeight: '600',
  },
  itemsList: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  itemThumb: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  itemTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  removeButton: {
    padding: 4,
  },
  removeButtonText: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: '700',
  },
  artisanText: {
    color: colors.mutedText,
    fontSize: 12,
  },
  unitPrice: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    marginVertical: 2,
  },
  itemBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EAE6DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.3,
  },
  qtyBtnText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  qtyText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    minWidth: 20,
    textAlign: 'center',
  },
  itemTotal: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  summaryTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryLabel: {
    color: colors.mutedText,
    fontSize: 14,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  freeShipping: {
    color: '#1F7A3E',
    fontSize: 14,
    fontWeight: '700',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E6E0D2',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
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
  actionContainer: {
    marginTop: spacing.md,
  },
});

