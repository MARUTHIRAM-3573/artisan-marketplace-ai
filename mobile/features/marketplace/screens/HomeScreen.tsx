import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge } from '@/components/ui/Badge';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useProducts } from '../hooks/useMarketplace';

export function HomeScreen() {
  const router = useRouter();
  const {
    products,
    categories,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    lang,
    setLang,
    refresh,
  } = useProducts();

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Title & Language Toggle */}
        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            <Badge label="Fair Trade • Artisan Direct" />
            <Text style={styles.title}>Artisan Marketplace</Text>
            <Text style={styles.subtitle}>
              Authentic handcrafted goods by local craftspeople across India.
            </Text>
          </View>

          {/* Language Toggle */}
          <View style={styles.langToggleContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch to English"
              style={[styles.langButton, lang === 'en' && styles.langButtonActive]}
              onPress={() => setLang('en')}
            >
              <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
                EN
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch to Hindi"
              style={[styles.langButton, lang === 'hi' && styles.langButtonActive]}
              onPress={() => setLang('hi')}
            >
              <Text style={[styles.langText, lang === 'hi' && styles.langTextActive]}>
                हिन्दी
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            accessibilityLabel={
              lang === 'hi'
                ? 'उत्पाद, सामग्री या शिल्पकार खोजें'
                : 'Search products, materials, or artisans'
            }
            placeholder={
              lang === 'hi'
                ? 'उत्पाद, सामग्री या शिल्पकार खोजें...'
                : 'Search products, materials, or artisans...'
            }
            placeholderTextColor={colors.mutedText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Category Horizontal Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <Pressable
            accessibilityRole="button"
            style={[
              styles.categoryChip,
              selectedCategory === 'all' && styles.categoryChipActive,
            ]}
            onPress={() => setSelectedCategory('all')}
          >
            <Text
              style={[
                styles.categoryChipText,
                selectedCategory === 'all' && styles.categoryChipTextActive,
              ]}
            >
              {lang === 'hi' ? 'सभी' : 'All'}
            </Text>
          </Pressable>

          {categories.map((cat) => {
            const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextActive,
                  ]}
                >
                  {cat.icon ? `${cat.icon} ` : ''}
                  {cat.name[lang] || cat.name.en}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Product Grid / List Content */}
        <View style={styles.productsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {lang === 'hi' ? 'विशेष शिल्प उत्पाद' : 'Featured Handcrafted Products'}
            </Text>
            <Text style={styles.productCount}>
              {products.length} {products.length === 1 ? 'item' : 'items'}
            </Text>
          </View>

          {loading && <LoadingState message="Loading marketplace products…" />}

          {!loading && error && (
            <ErrorState message={error} onRetry={() => void refresh()} />
          )}

          {!loading && !error && products.length === 0 && (
            <EmptyState
              title={lang === 'hi' ? 'कोई उत्पाद नहीं मिला' : 'No Products Found'}
              message={
                lang === 'hi'
                  ? 'कृपया दूसरा खोज शब्द आज़माएँ या फ़िल्टर साफ़ करें।'
                  : 'Try searching with a different term or clear the active category filter.'
              }
              actionLabel={lang === 'hi' ? 'फ़िल्टर साफ़ करें' : 'Clear Filters'}
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            />
          )}

          {!loading &&
            !error &&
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
    alignSelf: 'flex-start',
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    height: 46,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 0,
  },
  clearButton: {
    padding: spacing.xs,
  },
  clearText: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryScroll: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  categoryChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
  },
  categoryChipTextActive: {
    color: colors.primaryText,
    fontWeight: '600',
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
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  productCount: {
    color: colors.mutedText,
    fontSize: 13,
  },
});
