import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';
import type { UserRole } from '@/types/user';

export function RoleSelector({ value, onChange }: { value: UserRole; onChange(role: UserRole): void }) {
  return <View style={styles.group}>{(['buyer', 'artisan'] as const).map((role) => <Pressable key={role} accessibilityRole="radio" accessibilityState={{ checked: value === role }} onPress={() => onChange(role)} style={[styles.option, value === role && styles.selected]}><Text style={[styles.label, value === role && styles.selectedLabel]}>{role === 'buyer' ? 'Buyer' : 'Artisan'}</Text></Pressable>)}</View>;
}

const styles = StyleSheet.create({ group: { flexDirection: 'row', gap: spacing.sm }, option: { borderColor: colors.border, borderRadius: 10, borderWidth: 1, flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, selected: { backgroundColor: colors.badge, borderColor: colors.primary }, label: { color: colors.mutedText, fontWeight: '600' }, selectedLabel: { color: colors.primary } });
