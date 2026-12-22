import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';

export function CreateProductPlaceholderScreen() {
  return (
    <Screen>
      <View style={styles.container}>
        <Badge label="Core Artisan Workflow" />
        <Text style={styles.title}>Create Product</Text>
        <Text style={styles.subtitle}>
          AI-assisted studio: camera capture, voice cataloging, and smart pricing.
        </Text>

        <Card>
          <Text style={styles.cardTitle}>Workflow Stages</Text>
          <Text style={styles.cardBody}>
            1. Image Studio: Camera capture and AI enhancement (Increment 8)
          </Text>
          <Text style={styles.cardBody}>
            2. Voice Cataloger: Multilingual speech-to-catalog (Increment 9)
          </Text>
          <Text style={styles.cardBody}>
            3. Dynamic Pricing: Cost recommendation engine (Increment 10)
          </Text>
          <Text style={styles.cardBody}>
            4. Review & Publish: Final review and marketplace upload (Increment 11)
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
    marginBottom: spacing.xs,
  },
});
