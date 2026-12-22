import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

export function Badge({ label }: { label: string }) { return <View style={styles.badge}><Text style={styles.label}>{label}</Text></View>; }
const styles = StyleSheet.create({ badge: { alignSelf: 'flex-start', backgroundColor: colors.badge, borderRadius: 99, paddingHorizontal: spacing.sm, paddingVertical: 4 }, label: { color: colors.primary, fontSize: 13, fontWeight: '600' } });
