import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';

export function ArtisanMarketplaceScreen() {
  return (
    <Screen>
      <View style={styles.container}>
        <Badge label="Market Overview" />
        <Text style={styles.title}>Artisan Marketplace</Text>
        <Text style={styles.subtitle}>
          Browse live community listings to compare market offerings and pricing.
        </Text>

        <Card>
          <Text style={styles.cardTitle}>Live Catalog Feed</Text>
          <Text style={styles.cardBody}>
            Published artisan goods across regions will be visible here once marketplace data integration is active.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  cardBody: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
