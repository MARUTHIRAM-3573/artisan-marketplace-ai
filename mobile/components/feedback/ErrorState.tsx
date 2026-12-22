import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { colors, spacing } from '@/constants/theme';

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) { return <View accessibilityRole="alert" style={styles.container}><Text style={styles.title}>Something went wrong</Text><Text style={styles.message}>{message}</Text>{onRetry ? <Button title="Try again" onPress={onRetry} /> : null}</View>; }
const styles = StyleSheet.create({ container: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl }, title: { color: colors.danger, fontSize: 18, fontWeight: '600' }, message: { color: colors.mutedText, fontSize: 15, textAlign: 'center' } });
