import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import type { CatalogDraft } from '@/types/catalog';

interface CatalogFieldsFormProps {
  catalog: CatalogDraft;
  onChange: (updated: Partial<CatalogDraft>) => void;
}

const CATEGORIES = [
  { id: 'textiles', label: 'Textiles (वस्त्र)' },
  { id: 'pottery', label: 'Pottery (मिट्टी)' },
  { id: 'woodwork', label: 'Woodwork (काष्ठकला)' },
  { id: 'metalcraft', label: 'Metalcraft (धातुकला)' },
  { id: 'jewelry', label: 'Jewelry (गहने)' },
  { id: 'paintings', label: 'Paintings (चित्रकला)' },
];

export function CatalogFieldsForm({
  catalog,
  onChange,
}: CatalogFieldsFormProps) {
  return (
    <Card style={styles.container}>
      <Text style={styles.headerTitle}>Generated Product Catalog</Text>
      <Text style={styles.headerSubtitle}>
        AI generated these bilingual descriptions from your voice recording. You
        can edit any field below before proceeding to final review.
      </Text>

      {/* English Title */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>English Title</Text>
        <TextInput
          accessibilityLabel="English Title"
          style={styles.input}
          value={catalog.title.en}
          onChangeText={(text) =>
            onChange({
              title: { ...catalog.title, en: text },
            })
          }
          placeholder="e.g. Handcrafted Pure Silk Saree"
          placeholderTextColor={colors.mutedText}
        />
      </View>

      {/* Hindi Title */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Hindi Title (हिंदी शीर्षक)</Text>
        <TextInput
          accessibilityLabel="Hindi Title"
          style={styles.input}
          value={catalog.title.hi}
          onChangeText={(text) =>
            onChange({
              title: { ...catalog.title, hi: text },
            })
          }
          placeholder="उदा. हस्तनिर्मित शुद्ध रेशम साड़ी"
          placeholderTextColor={colors.mutedText}
        />
      </View>

      {/* English Description */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>English Description</Text>
        <TextInput
          accessibilityLabel="English Description"
          style={[styles.input, styles.multilineInput]}
          value={catalog.description.en}
          onChangeText={(text) =>
            onChange({
              description: { ...catalog.description, en: text },
            })
          }
          placeholder="Detailed craft description in English..."
          placeholderTextColor={colors.mutedText}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      {/* Hindi Description */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Hindi Description (हिंदी विवरण)</Text>
        <TextInput
          accessibilityLabel="Hindi Description"
          style={[styles.input, styles.multilineInput]}
          value={catalog.description.hi}
          onChangeText={(text) =>
            onChange({
              description: { ...catalog.description, hi: text },
            })
          }
          placeholder="विस्तृत शिल्प विवरण हिंदी में..."
          placeholderTextColor={colors.mutedText}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      {/* Category Selector */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Product Category</Text>
        <View style={styles.categoryChipsRow}>
          {CATEGORIES.map((cat) => {
            const isSelected = catalog.category === cat.id;
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                accessibilityLabel={`Select category ${cat.label}`}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected,
                ]}
                onPress={() => onChange({ category: cat.id })}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Materials */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Materials (Comma separated)</Text>
        <TextInput
          accessibilityLabel="Materials"
          style={styles.input}
          value={catalog.materials.join(', ')}
          onChangeText={(text) =>
            onChange({
              materials: text
                .split(',')
                .map((m) => m.trim())
                .filter(Boolean),
            })
          }
          placeholder="e.g. Mulberry Silk, Gold Zari"
          placeholderTextColor={colors.mutedText}
        />
      </View>

      {/* Keywords */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Search Keywords / Tags</Text>
        <TextInput
          accessibilityLabel="Search Keywords"
          style={styles.input}
          value={catalog.keywords.join(', ')}
          onChangeText={(text) =>
            onChange({
              keywords: text
                .split(',')
                .map((k) => k.trim())
                .filter(Boolean),
            })
          }
          placeholder="e.g. banarasi, handloom, wedding"
          placeholderTextColor={colors.mutedText}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 19,
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#FAF5EE',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  multilineInput: {
    minHeight: 90,
  },
  categoryChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  categoryChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  categoryChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#FFF',
    fontWeight: '700',
  },
});
