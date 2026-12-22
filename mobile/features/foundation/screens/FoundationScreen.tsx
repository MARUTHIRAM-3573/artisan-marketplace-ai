import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';

export function FoundationScreen() {
  return <Screen><View style={styles.content}><Badge label="Prototype foundation" /><Text style={styles.title}>Artisan Marketplace</Text><Text style={styles.subtitle}>The mobile foundation is ready for the next approved increment.</Text><Card><Text style={styles.cardTitle}>What is included</Text><Text style={styles.cardText}>Expo Router, shared UI primitives, feedback states, and a centralized Spring Boot API client.</Text></Card></View></Screen>;
}

const styles = StyleSheet.create({ content: { flex: 1, gap: spacing.lg, justifyContent: 'center' }, title: { color: colors.text, fontSize: 30, fontWeight: '700' }, subtitle: { color: colors.mutedText, fontSize: 17, lineHeight: 25 }, cardTitle: { color: colors.text, fontSize: 17, fontWeight: '600', marginBottom: spacing.xs }, cardText: { color: colors.mutedText, fontSize: 15, lineHeight: 22 } });
