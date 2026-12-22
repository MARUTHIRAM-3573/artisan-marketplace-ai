import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/state/auth/AuthContext';

export function ProfileScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <View style={styles.container}>
        <Badge label={user?.role === 'artisan' ? 'Artisan Profile' : 'Buyer Profile'} />
        <Text style={styles.title}>{user?.name ?? 'User Profile'}</Text>
        <Text style={styles.subtitle}>{user?.email}</Text>

        <Card>
          <Text style={styles.cardTitle}>Account Details</Text>
          <Text style={styles.cardBody}>
            Role: <Text style={styles.bold}>{user?.role ?? 'Unknown'}</Text>
          </Text>
          <Text style={styles.cardBody}>
            User ID: <Text style={styles.mono}>{user?.id ?? 'Unknown'}</Text>
          </Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Session</Text>
          <Text style={styles.cardBody}>
            Sign out of this device. You will be redirected to the sign in screen.
          </Text>
          <View style={styles.actionRow}>
            <Button
              title="Log out"
              onPress={() => void logout()}
            />
          </View>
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
  bold: {
    color: colors.text,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  mono: {
    color: colors.text,
    fontSize: 13,
  },
  actionRow: {
    marginTop: spacing.sm,
  },
});
