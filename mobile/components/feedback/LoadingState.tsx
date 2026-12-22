import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

export function LoadingState({ message = 'Loading…' }: { message?: string }) { return <View accessibilityRole="progressbar" style={styles.container}><ActivityIndicator color={colors.primary} /><Text style={styles.message}>{message}</Text></View>; }
const styles = StyleSheet.create({ container: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl }, message: { color: colors.mutedText, fontSize: 16 } });
