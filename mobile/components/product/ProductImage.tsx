import { useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/constants/theme';

interface ProductImageProps {
  uri?: string;
  category?: string;
  style?: StyleProp<ViewStyle>;
  aspectRatio?: number;
}

const CATEGORY_SYMBOLS: Record<string, string> = {
  textiles: '🧵',
  pottery: '🏺',
  woodwork: '🪵',
  metalcraft: '🪔',
  jewelry: '💎',
  paintings: '🎨',
};

export function ProductImage({ uri, category, style, aspectRatio = 1 }: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  const fallbackSymbol = category ? CATEGORY_SYMBOLS[category.toLowerCase()] ?? '🏺' : '🏺';

  if (!uri || hasError) {
    return (
      <View style={[styles.fallbackContainer, { aspectRatio }, style]}>
        <Text style={styles.fallbackIcon}>{fallbackSymbol}</Text>
        {category && <Text style={styles.fallbackLabel}>{category}</Text>}
      </View>
    );
  }

  return (
    <View style={[styles.imageContainer, { aspectRatio }, style]}>
      <Image
        source={{ uri }}
        style={styles.image}
        resizeMode="cover"
        onError={() => setHasError(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    backgroundColor: colors.badge,
    borderRadius: 8,
    overflow: 'hidden',
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallbackContainer: {
    backgroundColor: '#F3EFE6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    width: '100%',
    padding: 8,
  },
  fallbackIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
  fallbackLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
