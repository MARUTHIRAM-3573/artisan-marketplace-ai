import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';

interface CameraCaptureProps {
  onImageSelected: (data: {
    uri: string;
    fileName?: string;
    fileSize?: number;
    width?: number;
    height?: number;
  }) => void;
}

export function CameraCapture({ onImageSelected }: CameraCaptureProps) {
  const [isOpeningPicker, setIsOpeningPicker] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const handleTakePhoto = async () => {
    setPermissionError(null);
    setIsOpeningPicker(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setPermissionError(
          'Camera access is needed to photograph your crafts. Please allow camera permissions or choose a photo from your gallery.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        onImageSelected({
          uri: asset.uri,
          fileName: asset.fileName ?? 'captured-product-photo.jpg',
          fileSize: asset.fileSize,
          width: asset.width,
          height: asset.height,
        });
      }
    } catch {
      setPermissionError(
        'Unable to access camera on this device. Please try selecting a photo from the gallery.'
      );
    } finally {
      setIsOpeningPicker(false);
    }
  };

  const handlePickFromGallery = async () => {
    setPermissionError(null);
    setIsOpeningPicker(true);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setPermissionError(
          'Gallery access is needed to choose craft photos from your library. Please allow photo permissions.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        onImageSelected({
          uri: asset.uri,
          fileName: asset.fileName ?? 'gallery-product-photo.jpg',
          fileSize: asset.fileSize,
          width: asset.width,
          height: asset.height,
        });
      }
    } catch {
      setPermissionError(
        'Unable to access photo library. Please check device permissions.'
      );
    } finally {
      setIsOpeningPicker(false);
    }
  };

  return (
    <View style={styles.container}>
      {permissionError ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorTitle}>Permission Needed</Text>
          <Text style={styles.errorText}>{permissionError}</Text>
          <View style={styles.errorActions}>
            <Button
              title="Try Again"
              variant="outline"
              onPress={() => setPermissionError(null)}
            />
          </View>
        </Card>
      ) : null}

      <Card>
        <Badge label="Step 1 of 4 • Image Studio" />
        <Text style={styles.heading}>Add Product Photo</Text>
        <Text style={styles.description}>
          Take a fresh photo of your handmade craft or select an existing one
          from your gallery.
        </Text>

        <View style={styles.actionsContainer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take Photo with Camera"
            style={({ pressed }) => [
              styles.actionButton,
              styles.primaryActionButton,
              pressed && styles.actionButtonPressed,
            ]}
            disabled={isOpeningPicker}
            onPress={handleTakePhoto}
          >
            <View style={styles.actionIconBadge}>
              <Text style={styles.actionIconText}>📷</Text>
            </View>
            <Text style={styles.primaryActionTitle}>Take Photo</Text>
            <Text style={styles.primaryActionSubtitle}>
              Open camera & capture craft
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose from Gallery"
            style={({ pressed }) => [
              styles.actionButton,
              styles.secondaryActionButton,
              pressed && styles.actionButtonPressed,
            ]}
            disabled={isOpeningPicker}
            onPress={handlePickFromGallery}
          >
            <View style={styles.actionIconBadge}>
              <Text style={styles.actionIconText}>🖼️</Text>
            </View>
            <Text style={styles.secondaryActionTitle}>Choose from Gallery</Text>
            <Text style={styles.secondaryActionSubtitle}>
              Select from stored photos
            </Text>
          </Pressable>
        </View>

        {isOpeningPicker ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Opening image picker…</Text>
          </View>
        ) : null}
      </Card>

      <Card style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>💡 Photography Tips for Artisans</Text>
        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Natural Light: </Text>
            Photograph near an open door or window during morning or afternoon
            light.
          </Text>
        </View>
        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Clean Surface: </Text>
            Place your item on a plain, neutral background like light cloth or
            wood.
          </Text>
        </View>
        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>•</Text>
          <Text style={styles.tipText}>
            <Text style={styles.tipBold}>Framing: </Text>
            Capture the full item with some margin around the edges for AI
            enhancement.
          </Text>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  heading: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  description: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  actionsContainer: {
    gap: spacing.md,
  },
  actionButton: {
    borderRadius: 14,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  primaryActionButton: {
    backgroundColor: '#FAF5EE',
    borderColor: colors.primary,
  },
  secondaryActionButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  actionButtonPressed: {
    opacity: 0.85,
  },
  actionIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  actionIconText: {
    fontSize: 24,
  },
  primaryActionTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  primaryActionSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  secondaryActionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  secondaryActionSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  loadingText: {
    color: colors.mutedText,
    fontSize: 14,
  },
  errorCard: {
    backgroundColor: '#FDF2F2',
    borderColor: colors.danger,
    borderWidth: 1,
  },
  errorTitle: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  errorText: {
    color: '#7F1D1D',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  errorActions: {
    alignItems: 'flex-start',
  },
  tipsCard: {
    backgroundColor: '#F9FAFB',
    borderColor: colors.border,
    borderWidth: 1,
  },
  tipsTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  tipBullet: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '700',
    width: 16,
    lineHeight: 20,
  },
  tipText: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  tipBold: {
    color: colors.text,
    fontWeight: '600',
  },
});
