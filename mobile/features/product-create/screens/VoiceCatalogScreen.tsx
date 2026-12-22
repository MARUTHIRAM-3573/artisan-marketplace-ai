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
  catalogGenerationApi,
  type CatalogGenerationService,
} from '../services/catalogGenerationApi';
import { useProductDraft } from '../state/ProductDraftContext';
import { CatalogFieldsForm } from '../components/CatalogFieldsForm';
import { VoiceRecorder } from '../components/VoiceRecorder';

interface VoiceCatalogScreenProps {
  service?: CatalogGenerationService;
}

export function VoiceCatalogScreen({
  service = catalogGenerationApi,
}: VoiceCatalogScreenProps) {
  const {
    draft,
    setStep,
    setCatalogAudio,
    startCatalogGeneration,
    setGeneratedCatalog,
    setCatalogError,
    updateCatalogFields,
    resetCatalog,
  } = useProductDraft();

  const [isGenerating, setIsGenerating] = useState(false);

  const imageDraft = draft.image;
  const catalogDraft = draft.catalog;

  const handleGenerateCatalog = async () => {
    if (!catalogDraft?.audioUri || isGenerating) return;

    setIsGenerating(true);
    startCatalogGeneration();

    try {
      const result = await service.generateCatalog({
        audioUri: catalogDraft.audioUri,
        imageUri: imageDraft?.enhancedUri ?? imageDraft?.originalUri,
      });
      setGeneratedCatalog(result);
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'Unable to generate catalog from voice recording. Please retry.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const hasGeneratedContent =
    catalogDraft?.status === 'generated' &&
    Boolean(catalogDraft.title.en.trim());

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Badge label="Artisan Studio • Step 2 of 4" />
          <Text style={styles.title}>Multilingual Voice Cataloger</Text>
          <Text style={styles.subtitle}>
            Record a short voice note describing your handmade craft. AI
            automatically transcribes your words and generates polished
            bilingual listings in English and Hindi.
          </Text>
        </View>

        {/* Accepted Product Photo Snapshot from Step 1 */}
        {imageDraft && (
          <Card style={styles.photoSnapshotCard}>
            <View style={styles.snapshotRow}>
              <Image
                source={{
                  uri: imageDraft.enhancedUri ?? imageDraft.originalUri,
                }}
                style={styles.snapshotImage}
                resizeMode="cover"
              />
              <View style={styles.snapshotInfo}>
                <Badge label="Step 1 Photo Ready" />
                <Text style={styles.snapshotTitle} numberOfLines={1}>
                  {imageDraft.fileName ?? 'Product Photo Ready'}
                </Text>
                <Text style={styles.snapshotSubtitle}>
                  Describe this craft in your voice recording below
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Voice Recorder Component */}
        <VoiceRecorder
          existingAudioUri={catalogDraft?.audioUri}
          onRecordingComplete={(audioUri, durationMs) =>
            setCatalogAudio(audioUri, durationMs)
          }
          onReset={resetCatalog}
        />

        {/* Action: Generate Catalog from Voice */}
        {catalogDraft?.audioUri &&
          catalogDraft.status === 'recorded' &&
          !isGenerating && (
            <Card style={styles.generatePromptCard}>
              <Text style={styles.generatePromptTitle}>Audio Ready!</Text>
              <Text style={styles.generatePromptSubtitle}>
                Tap below to transcribe your voice description and automatically
                generate English & Hindi product details.
              </Text>
              <Button
                title="✨ Generate Catalog with AI"
                onPress={handleGenerateCatalog}
              />
            </Card>
          )}

        {/* Processing State */}
        {catalogDraft?.status === 'generating' && (
          <Card style={styles.processingCard}>
            <LoadingState message="AI is transcribing voice & generating bilingual catalog descriptions… Creating English & Hindi titles, descriptions, and craft tags." />
          </Card>
        )}

        {/* Generation Error State */}
        {catalogDraft?.status === 'failed' && (
          <Card style={styles.errorCard}>
            <ErrorState
              message={
                catalogDraft.error ??
                'Voice transcription failed. Please check connection and retry.'
              }
              onRetry={handleGenerateCatalog}
            />
          </Card>
        )}

        {/* Recognized Transcript Card */}
        {catalogDraft?.recognizedText ? (
          <Card style={styles.transcriptCard}>
            <Text style={styles.transcriptBadge}>
              🎙️ Recognized Voice Transcript
            </Text>
            <Text style={styles.transcriptText}>
              &quot;{catalogDraft.recognizedText}&quot;
            </Text>
          </Card>
        ) : null}

        {/* Editable Catalog Fields Form */}
        {hasGeneratedContent && (
          <CatalogFieldsForm
            catalog={catalogDraft}
            onChange={(updated) => updateCatalogFields(updated)}
          />
        )}

        {/* Navigation Actions */}
        <View style={styles.footerActions}>
          {hasGeneratedContent ? (
            <Button
              title="Continue to Pricing Assistant →"
              onPress={() => setStep('pricing')}
            />
          ) : null}

          <Button
            title="← Back to Photo Studio"
            variant="outline"
            onPress={() => setStep('image')}
          />
        </View>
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
  photoSnapshotCard: {
    backgroundColor: '#FAF5EE',
    borderColor: '#E8D8C0',
    borderWidth: 1,
  },
  snapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  snapshotImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  snapshotInfo: {
    flex: 1,
    gap: 2,
  },
  snapshotTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  snapshotSubtitle: {
    color: colors.mutedText,
    fontSize: 12,
  },
  generatePromptCard: {
    backgroundColor: '#FAF5EE',
    borderColor: colors.primary,
    borderWidth: 1.5,
    gap: spacing.sm,
  },
  generatePromptTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  generatePromptSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  processingCard: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  errorCard: {
    paddingVertical: spacing.md,
  },
  transcriptCard: {
    backgroundColor: '#F0F9FF',
    borderColor: '#BAE6FD',
    borderWidth: 1,
    gap: spacing.xs,
  },
  transcriptBadge: {
    color: '#0369A1',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  transcriptText: {
    color: '#0C4A6E',
    fontSize: 14,
    lineHeight: 21,
    fontStyle: 'italic',
  },
  footerActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
