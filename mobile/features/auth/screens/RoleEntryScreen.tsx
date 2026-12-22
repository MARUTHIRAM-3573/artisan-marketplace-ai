import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/state/auth/AuthContext';
import type { UserRole } from '@/types/user';

export function RoleEntryScreen({ role }: { role: UserRole }) {
  const { logout, user } = useAuth();
  const title = role === 'buyer' ? 'Buyer access confirmed' : 'Artisan access confirmed';
  return <Screen><View style={styles.content}><Text style={styles.title}>{title}</Text><Card><Text style={styles.message}>Signed in as {user?.email}. The {role} navigation shell will be added in the next approved increment.</Text></Card><Button title="Log out" onPress={() => void logout()} /></View></Screen>;
}
const styles = StyleSheet.create({ content: { flex: 1, gap: spacing.lg, justifyContent: 'center' }, title: { color: colors.text, fontSize: 28, fontWeight: '700' }, message: { color: colors.mutedText, fontSize: 16, lineHeight: 24 } });
