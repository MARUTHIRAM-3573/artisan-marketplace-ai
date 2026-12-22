import { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import {
  imageEnhancementApi,
  type ImageEnhancementService,
} from '../services/imageEnhancementApi';
import { useProductDraft } from '../state/ProductDraftContext';
import { BeforeAfterCompare } from '../components/BeforeAfterCompare';
import { CameraCapture } from '../components/CameraCapture';

interface ImageStudioScreenProps {
  service?: ImageEnhancementService;
}

export function ImageStudioScreen({
  service = imageEnhancementApi,
}: ImageStudioScreenProps) {
  const {
    draft,
    setStep,
    selectImage,
    startEnhancing,
    setEnhanced,
    setEnhancementError,
    acceptEnhancedImage,
    resetImage,
  } = useProductDraft();

  const [isEnhancing, setIsEnhancing] = useState(false);

  const imageDraft = draft.image;

  const handleEnhance = async () => {
    if (!imageDraft?.originalUri || isEnhancing) return;

    setIsEnhancing(true);
    startEnhancing();

    try {
      const result = await service.enhanceImage({
        imageUri: imageDraft.originalUri,
        fileName: imageDraft.fileName,
        width: imageDraft.width,
        height: imageDraft.height,
        fileSize: imageDraft.fileSize,
      });
      setEnhanced(result);
    } catch (err) {
      setEnhancementError(
        err instanceof Error
          ? err.message
          : 'Unable to enhance image. Please check your connection and try again.'
      );
    } finally {
      setIsEnhancing(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Badge label="Artisan Studio • Step 1 of 4" />
          <Text style={styles.title}>AI Image Enhancer</Text>
          <Text style={styles.subtitle}>
            Transform raw handmade craft photos into studio-grade marketplace
            listings with automated lighting balance and background refinement.
          </Text>
        </View>

        {/* State 1: No Image Selected yet */}
        {!imageDraft && (
          <CameraCapture onImageSelected={(data) => selectImage(data)} />
        )}

        {/* State 2: Raw Image Preview (Ready to Enhance) */}
        {imageDraft && imageDraft.status === 'preview' && (
          <Card>
            <View style={styles.previewHeaderRow}>
              <Text style={styles.previewTitle}>Selected Photo Preview</Text>
              <Badge label="Raw Capture" />
            </View>

            <View style={styles.previewImageWrapper}>
              <Image
                source={{ uri: imageDraft.originalUri }}
                style={styles.previewImage}
                resizeMode="cover"
              />
            </View>

            <View style={styles.metaRow}>
              {imageDraft.fileName ? (
                <Text style={styles.metaText} numberOfLines={1}>
                  📁 {imageDraft.fileName}
                </Text>
              ) : null}
              {imageDraft.width && imageDraft.height ? (
                <Text style={styles.metaText}>
                  📐 {imageDraft.width} × {imageDraft.height} px
                </Text>
              ) : null}
            </View>

            <View style={styles.actionsRow}>
              <Button
                title="Enhance with AI Studio"
                disabled={isEnhancing}
                onPress={handleEnhance}
              />
              <Button
                title="Replace / Retake"
                variant="outline"
                disabled={isEnhancing}
                onPress={resetImage}
              />
            </View>
          </Card>
        )}

        {/* State 3: Processing */}
        {imageDraft && imageDraft.status === 'processing' && (
          <Card style={styles.processingCard}>
            <LoadingState message="AI Studio is enhancing your product photo… Optimizing studio lighting, balancing contrast, and sharpening craft textures." />
          </Card>
        )}

        {/* State 4: Enhancement Failed */}
        {imageDraft && imageDraft.status === 'failed' && (
          <Card style={styles.failedCard}>
            <ErrorState
              message={
                imageDraft.error ??
                'Unable to complete AI image enhancement. Please retry.'
              }
              onRetry={handleEnhance}
            />
            <View style={styles.retryActionsRow}>
              <Button
                title="Choose Different Photo"
                variant="outline"
                onPress={resetImage}
              />
            </View>
          </Card>
        )}

        {/* State 5: Enhanced Result with Before / After Toggle */}
        {imageDraft && imageDraft.status === 'enhanced' && (
          <Card>
            <View style={styles.previewHeaderRow}>
              <Text style={styles.previewTitle}>Enhancement Results</Text>
              <Badge label="AI Complete" />
            </View>

            <BeforeAfterCompare
              originalUri={imageDraft.originalUri}
              enhancedUri={
                imageDraft.enhancedUri ?? imageDraft.originalUri
              }
              enhancementsApplied={imageDraft.enhancementsApplied}
            />

            <View style={styles.actionsRow}>
              <Button
                title="Accept Enhanced Photo"
                onPress={acceptEnhancedImage}
              />
              <Button
                title="Retry Enhancement"
                variant="outline"
                onPress={handleEnhance}
              />
              <Button
                title="Discard & Retake"
                variant="ghost"
                onPress={resetImage}
              />
            </View>
          </Card>
        )}

        {/* State 6: Accepted Draft State */}
        {imageDraft && imageDraft.status === 'accepted' && (
          <Card style={styles.acceptedCard}>
            <View style={styles.acceptedBadgeRow}>
              <View style={styles.checkmarkBadge}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
              <View style={styles.acceptedTextColumn}>
                <Text style={styles.acceptedTitle}>Photo Saved to Draft</Text>
                <Text style={styles.acceptedSubtitle}>
                  Ready for multilingual voice cataloging
                </Text>
              </View>
            </View>

            <View style={styles.acceptedThumbnailWrapper}>
              <Image
                source={{
                  uri: imageDraft.enhancedUri ?? imageDraft.originalUri,
                }}
                style={styles.acceptedThumbnail}
                resizeMode="cover"
              />
            </View>

            <View style={styles.nextStepBanner}>
              <Text style={styles.nextStepHeader}>Next Step (Increment 9):</Text>
              <Text style={styles.nextStepBody}>
                Multilingual Voice Cataloger — Speak naturally about your craft in
                Hindi or English to automatically generate titles, descriptions,
                materials, and marketplace tags.
              </Text>
            </View>

            <View style={styles.acceptedActions}>
              <Button
                title="Continue to Voice Cataloger →"
                onPress={() => setStep('voice')}
              />
              <Button
                title="Change Photo"
                variant="outline"
                onPress={resetImage}
              />
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  previewImageWrapper: {
    width: '100%',
    height: 260,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: 2,
  },
  metaText: {
    color: colors.mutedText,
    fontSize: 12,
  },
  actionsRow: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  processingCard: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  failedCard: {
    paddingVertical: spacing.md,
  },
  retryActionsRow: {
    marginTop: spacing.md,
  },
  acceptedCard: {
    backgroundColor: '#F7FDF9',
    borderColor: '#C6E8D2',
    borderWidth: 1,
    gap: spacing.md,
  },
  acceptedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkmarkBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  acceptedTextColumn: {
    flex: 1,
  },
  acceptedTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  acceptedSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
  },
  acceptedThumbnailWrapper: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
  },
  acceptedThumbnail: {
    width: '100%',
    height: '100%',
  },
  nextStepBanner: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  nextStepHeader: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  nextStepBody: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  acceptedActions: {
    marginTop: spacing.xs,
  },
});
