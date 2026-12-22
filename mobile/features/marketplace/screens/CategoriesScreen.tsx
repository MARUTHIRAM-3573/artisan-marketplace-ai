import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useProducts } from '../hooks/useMarketplace';

export function CategoriesScreen() {
  const router = useRouter();
  const {
    products,
    categories,
    loading,
    selectedCategory,
    setSelectedCategory,
    lang,
    setLang,
  } = useProducts('all');

  const activeCategory =
    selectedCategory !== 'all'
      ? categories.find((c) => c.id.toLowerCase() === selectedCategory.toLowerCase())
      : null;

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header & Language Toggle */}
        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            <Badge label="Traditional Crafts" />
            <Text style={styles.title}>
              {lang === 'hi' ? 'शिल्प श्रेणियां' : 'Craft Categories'}
            </Text>
            <Text style={styles.subtitle}>
              {lang === 'hi'
                ? 'विभिन्न पारंपरिक कला रूपों और सामग्रियों के अनुसार खोजें'
                : 'Explore artisan works categorized by craft heritage and materials'}
            </Text>
          </View>

          <View style={styles.langToggleContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="English"
              accessibilityState={{ selected: lang === 'en' }}
              style={[styles.langButton, lang === 'en' && styles.langButtonActive]}
              onPress={() => setLang('en')}
            >
              <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
                EN
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="हिन्दी (Hindi)"
              accessibilityState={{ selected: lang === 'hi' }}
              style={[styles.langButton, lang === 'hi' && styles.langButtonActive]}
              onPress={() => setLang('hi')}
            >
              <Text style={[styles.langText, lang === 'hi' && styles.langTextActive]}>
                हिन्दी
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Category Selector Grid / Cards */}
        <View style={styles.categorySection}>
          <Text style={styles.sectionTitle}>
            {lang === 'hi' ? 'श्रेणी चुनें' : 'Choose a Craft'}
          </Text>

          <View style={styles.categoryList}>
            {categories.map((cat) => {
              const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
              return (
                <Pressable
                  key={cat.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${cat.name[lang] || cat.name.en}`}
                  style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}
                  onPress={() =>
                    setSelectedCategory(isSelected ? 'all' : cat.id)
                  }
                >
                  <Text style={styles.categoryIcon}>{cat.icon ?? '🏺'}</Text>
                  <View style={styles.categoryInfo}>
                    <Text
                      style={[
                        styles.categoryName,
                        isSelected && styles.categoryNameSelected,
                      ]}
                    >
                      {cat.name[lang] || cat.name.en}
                    </Text>
                    {cat.description && (
                      <Text style={styles.categoryDesc} numberOfLines={2}>
                        {cat.description[lang] || cat.description.en}
                      </Text>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Filtered Products Section */}
        <View style={styles.productsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {activeCategory
                ? activeCategory.name[lang] || activeCategory.name.en
                : lang === 'hi'
                ? 'सभी उत्पाद'
                : 'All Craft Products'}
            </Text>
            {selectedCategory !== 'all' && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedCategory('all')}
              >
                <Text style={styles.showAllText}>
                  {lang === 'hi' ? 'सभी देखें' : 'View All'}
                </Text>
              </Pressable>
            )}
          </View>

          {loading && <LoadingState message="Loading category products…" />}

          {!loading && products.length === 0 && (
            <EmptyState
              title={lang === 'hi' ? 'कोई उत्पाद नहीं' : 'No Products Available'}
              message={
                lang === 'hi'
                  ? 'इस श्रेणी में वर्तमान में कोई उत्पाद उपलब्ध नहीं है।'
                  : 'There are currently no products under this category.'
              }
              actionLabel={lang === 'hi' ? 'सभी श्रेणियां देखें' : 'View All Categories'}
              onAction={() => setSelectedCategory('all')}
            />
          )}

          {!loading &&
            products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                lang={lang}
                onPress={(item) =>
                  router.push(`/(buyer)/product/${item.id}` as any)
                }
              />
            ))}
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  headerTextContainer: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 2,
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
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
  categorySection: {
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  categoryList: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  categoryCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#F3F9F5',
  },
  categoryIcon: {
    fontSize: 28,
  },
  categoryInfo: {
    flex: 1,
    gap: 2,
  },
  categoryName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  categoryNameSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  categoryDesc: {
    color: colors.mutedText,
    fontSize: 12,
    lineHeight: 16,
  },
  productsSection: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  showAllText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});
