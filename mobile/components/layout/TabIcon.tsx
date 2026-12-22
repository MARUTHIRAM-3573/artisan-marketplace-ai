import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { colors } from '@/constants/theme';

export type TabIconName =
  | 'home'
  | 'categories'
  | 'cart'
  | 'orders'
  | 'profile'
  | 'dashboard'
  | 'marketplace'
  | 'create';

interface TabIconProps {
  name: TabIconName;
  color?: ColorValue | string;
  focused: boolean;
  prominent?: boolean;
}

const ICON_SYMBOLS: Record<TabIconName, string> = {
  home: '⌂',
  categories: '⊞',
  cart: '🛒',
  orders: '📋',
  profile: '👤',
  dashboard: '▤',
  marketplace: '🛍',
  create: '＋',
};

export function TabIcon({ name, color, focused, prominent = false }: TabIconProps) {
  if (prominent) {
    return (
      <View style={styles.prominentContainer}>
        <View style={styles.prominentButton}>
          <Text style={styles.prominentText}>＋</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, focused && styles.focusedContainer]}>
      <Text style={[styles.iconText, { color }]}>{ICON_SYMBOLS[name] ?? '•'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
  },
  focusedContainer: {
    transform: [{ scale: 1.08 }],
  },
  iconText: {
    fontSize: 20,
    lineHeight: 24,
    textAlign: 'center',
  },
  prominentContainer: {
    top: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prominentButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  prominentText: {
    color: colors.primaryText,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 30,
    marginTop: -2,
  },
});
