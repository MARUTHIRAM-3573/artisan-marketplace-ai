import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

interface BeforeAfterCompareProps {
  originalUri: string;
  enhancedUri: string;
  enhancementsApplied?: string[];
}

export function BeforeAfterCompare({
  originalUri,
  enhancedUri,
  enhancementsApplied = [
    'Studio lighting balanced',
    'Background contrast softened',
    'Craft textures & weaves sharpened',
    'True-to-life color calibration',
  ],
}: BeforeAfterCompareProps) {
  const [activeTab, setActiveTab] = useState<'enhanced' | 'original'>('enhanced');

  const currentUri = activeTab === 'enhanced' ? enhancedUri : originalUri;

  return (
    <View style={styles.container}>
      {/* Segmented Toggle */}
      <View style={styles.segmentContainer}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'enhanced' }}
          accessibilityLabel="View Studio Enhanced version"
          style={[
            styles.segmentButton,
            activeTab === 'enhanced' && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab('enhanced')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'enhanced' && styles.segmentTextActive,
            ]}
          >
            ✨ Enhanced (AI Studio)
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'original' }}
          accessibilityLabel="View Original Raw Photo"
          style={[
            styles.segmentButton,
            activeTab === 'original' && styles.segmentButtonActive,
          ]}
          onPress={() => setActiveTab('original')}
        >
          <Text
            style={[
              styles.segmentText,
              activeTab === 'original' && styles.segmentTextActive,
            ]}
          >
            Original (Raw)
          </Text>
        </Pressable>
      </View>

      {/* Image Display */}
      <View style={styles.imageWrapper}>
        <Image
          source={{ uri: currentUri }}
          style={styles.image}
          resizeMode="cover"
        />
        <View style={styles.imageBadge}>
          <Text style={styles.imageBadgeText}>
            {activeTab === 'enhanced'
              ? 'AI Studio Enhanced'
              : 'Original Capture'}
          </Text>
        </View>
      </View>

      {/* Enhancements Applied Breakdown */}
      {activeTab === 'enhanced' && (
        <View style={styles.enhancementListContainer}>
          <Text style={styles.enhancementListTitle}>
            Applied Studio Optimizations:
          </Text>
          <View style={styles.chipsRow}>
            {enhancementsApplied.map((item, idx) => (
              <View key={idx} style={styles.chip}>
                <Text style={styles.chipCheck}>✓</Text>
                <Text style={styles.chipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#EBEBEB',
    borderRadius: 10,
    padding: 3,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.surface,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
  },
  segmentText: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  imageWrapper: {
    width: '100%',
    height: 280,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
  },
  imageBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  enhancementListContainer: {
    backgroundColor: '#FAF5EE',
    borderRadius: 10,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E8D8C0',
  },
  enhancementListTitle: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#E2D3C1',
    gap: 4,
  },
  chipCheck: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '500',
  },
});
