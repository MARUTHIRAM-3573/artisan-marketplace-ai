import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/constants/theme';
import {
  productPublishApi,
  type ProductPublishService,
} from '../services/productPublishApi';
import { useProductDraft } from '../state/ProductDraftContext';

interface ReviewPublishScreenProps {
  publishService?: ProductPublishService;
}

export function ReviewPublishScreen({
  publishService = productPublishApi,
}: ReviewPublishScreenProps) {
  const router = useRouter();
  const { draft, setStep, setPublished, clearDraft } = useProductDraft();

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const imageDraft = draft.image;
  const catalogDraft = draft.catalog;
  const isPublished = Boolean(draft.published) || draft.step === 'published';

  const handlePublish = async () => {
    if (isSubmittingRef.current || isPublishing) return;
    isSubmittingRef.current = true;
    setIsPublishing(true);
    setPublishError(null);

    // Validate required fields
    const photoUri = imageDraft?.enhancedUri ?? imageDraft?.originalUri;
    if (!photoUri) {
      isSubmittingRef.current = false;
      setIsPublishing(false);
      setPublishError('A product photo is required to publish.');
      return;
    }

    if (!catalogDraft?.title.en.trim() || !catalogDraft?.title.hi.trim()) {
      isSubmittingRef.current = false;
      setIsPublishing(false);
      setPublishError('Product titles in both English and Hindi are required.');
      return;
    }

    try {
      const result = await publishService.publishProduct({
        imageUri: photoUri,
        title: catalogDraft.title,
        description: catalogDraft.description,
        category: catalogDraft.category,
        materials: catalogDraft.materials,
        keywords: catalogDraft.keywords,
        price: draft.pricing?.finalPrice ?? draft.pricing?.recommendedPrice,
      });

      setPublished(result);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : 'Unable to publish product. Please check your network and try again.'
      );
    } finally {
      isSubmittingRef.current = false;
      setIsPublishing(false);
    }
  };

  // Published Success View
  if (isPublished && draft.published) {
    return (
      <Screen>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <Text style={styles.successIconText}>✓</Text>
            </View>

            <Text style={styles.successTitle}>Product Published!</Text>
            <Text style={styles.successSubtitle}>
              Your handmade craft listing has been published to the artisan
              marketplace.
            </Text>

            <View style={styles.successMetaBox}>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Listing ID:</Text>
                <Text style={styles.metaValue} testID="published-product-id">
                  {draft.published.productId}
                </Text>
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Status:</Text>
                <Badge label="Active Listing" />
              </View>
              <View style={styles.metaLine}>
                <Text style={styles.metaLabel}>Published At:</Text>
                <Text style={styles.metaValue}>
                  {new Date(draft.published.publishedAt).toLocaleDateString()}
                </Text>
              </View>
            </View>

            <View style={styles.successActions}>
              <Button
                title="Create Another Product"
                onPress={() => clearDraft()}
              />
              <Button
                title="Browse Marketplace"
                variant="outline"
                onPress={() => router.push('/(artisan)/marketplace')}
              />
            </View>
          </Card>
        </ScrollView>
      </Screen>
    );
  }

  const displayImageUri = imageDraft?.enhancedUri ?? imageDraft?.originalUri;

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Badge label="Artisan Studio • Step 4 of 4" />
          <Text style={styles.title}>Review & Publish</Text>
          <Text style={styles.subtitle}>
            Review your studio photo, AI-generated bilingual catalog, and
            details before making your craft available to buyers.
          </Text>
        </View>

        {publishError && (
          <ErrorState
            message={publishError}
            onRetry={handlePublish}
          />
        )}

        {/* 1. Product Image Card */}
        <Card style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Product Photo</Text>
            <Button
              title="Edit Photo"
              variant="ghost"
              onPress={() => setStep('image')}
            />
          </View>

          {displayImageUri ? (
            <View style={styles.imagePreviewWrapper}>
              <Image
                source={{ uri: displayImageUri }}
                style={styles.imagePreview}
                resizeMode="cover"
                testID="review-product-image"
              />
              {imageDraft?.enhancedUri && (
                <View style={styles.enhancedBadgeOverlay}>
                  <Badge label="AI Enhanced" />
                </View>
              )}
            </View>
          ) : (
            <Text style={styles.missingWarningText}>
              No photo selected. Please go back to Step 1.
            </Text>
          )}
        </Card>

        {/* 2. Bilingual Catalog Content Card */}
        <Card style={styles.sectionCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Catalog Details</Text>
            <Button
              title="Edit Details"
              variant="ghost"
              onPress={() => setStep('voice')}
            />
          </View>

          {/* Titles */}
          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Title (English)</Text>
            <Text style={styles.detailValue} testID="review-title-en">
              {catalogDraft?.title.en || 'Not specified'}
            </Text>
          </View>

          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Title (Hindi / हिन्दी)</Text>
            <Text style={styles.detailValue} testID="review-title-hi">
              {catalogDraft?.title.hi || 'Not specified'}
            </Text>
          </View>

          {/* Descriptions */}
          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Description (English)</Text>
            <Text style={styles.descriptionText} testID="review-desc-en">
              {catalogDraft?.description.en || 'Not specified'}
            </Text>
          </View>

          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Description (Hindi / हिन्दी)</Text>
            <Text style={styles.descriptionText} testID="review-desc-hi">
              {catalogDraft?.description.hi || 'Not specified'}
            </Text>
          </View>

          {/* Category */}
          <View style={styles.detailBlock}>
            <Text style={styles.detailLabel}>Category</Text>
            <View style={styles.tagRow}>
              <Badge
                label={catalogDraft?.category?.toUpperCase() || 'GENERAL'}
              />
            </View>
          </View>

          {/* Materials */}
          {catalogDraft?.materials && catalogDraft.materials.length > 0 && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Materials</Text>
              <View style={styles.chipsContainer}>
                {catalogDraft.materials.map((mat, i) => (
                  <View key={i} style={styles.chip}>
                    <Text style={styles.chipText}>{mat}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Keywords */}
          {catalogDraft?.keywords && catalogDraft.keywords.length > 0 && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Search Keywords</Text>
              <View style={styles.chipsContainer}>
                {catalogDraft.keywords.map((kw, i) => (
                  <View key={i} style={styles.keywordChip}>
                    <Text style={styles.keywordChipText}>#{kw}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </Card>

        {/* 3. Pricing Section */}
        <Card style={styles.pricingCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Pricing Details</Text>
            <Button
              title="Edit Price"
              variant="ghost"
              onPress={() => setStep('pricing')}
            />
          </View>

          {draft.pricing?.finalPrice != null ||
          draft.pricing?.recommendedPrice != null ? (
            <View style={styles.pricingDetailsContainer}>
              <View style={styles.priceHighlightRow}>
                <Text style={styles.detailLabel}>Final Listing Price</Text>
                <Text style={styles.priceHighlight} testID="review-final-price">
                  ₹{draft.pricing?.finalPrice ?? draft.pricing?.recommendedPrice}
                </Text>
              </View>

              <View style={styles.metaPriceRow}>
                {draft.pricing?.rawMaterialCost != null ? (
                  <View style={styles.metaPriceCol}>
                    <Text style={styles.detailLabel}>Material Cost</Text>
                    <Text
                      style={styles.detailValue}
                      testID="review-material-cost"
                    >
                      ₹{draft.pricing.rawMaterialCost}
                    </Text>
                  </View>
                ) : null}

                {draft.pricing?.laborCost != null &&
                draft.pricing.laborCost > 0 ? (
                  <View style={styles.metaPriceCol}>
                    <Text style={styles.detailLabel}>Estimated Labor</Text>
                    <Text style={styles.detailValue} testID="review-labor-cost">
                      ₹{draft.pricing.laborCost}
                    </Text>
                  </View>
                ) : null}

                {draft.pricing?.suggestedRange ? (
                  <View style={styles.metaPriceCol}>
                    <Text style={styles.detailLabel}>Suggested Range</Text>
                    <Text
                      style={styles.detailValue}
                      testID="review-suggested-range"
                    >
                      ₹{draft.pricing.suggestedRange.min} – ₹
                      {draft.pricing.suggestedRange.max}
                    </Text>
                  </View>
                ) : null}
              </View>

              {draft.pricing?.recommendedPrice != null ? (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>AI Recommended Price</Text>
                  <Text
                    style={styles.detailValue}
                    testID="review-recommended-price"
                  >
                    ₹{draft.pricing.recommendedPrice}
                  </Text>
                </View>
              ) : null}

              {draft.pricing?.reasoning ? (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>Pricing Rationale</Text>
                  <Text
                    style={styles.descriptionText}
                    testID="review-pricing-reasoning"
                  >
                    {draft.pricing.reasoning}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <View style={styles.pricingNotice}>
              <Text style={styles.pricingNoticeTitle}>
                No Pricing Established
              </Text>
              <Text style={styles.pricingNoticeBody}>
                Pricing was not finalized via the Dynamic Pricing Assistant. Please
                set a price before publishing.
              </Text>
              <Button
                title="Set Product Price"
                variant="outline"
                onPress={() => setStep('pricing')}
              />
            </View>
          )}
        </Card>

        {/* 4. Action Footer */}
        <View style={styles.footerActions}>
          {isPublishing ? (
            <LoadingState message="Publishing product to marketplace..." />
          ) : (
            <>
              <Button
                title="Publish Product Listing"
                onPress={handlePublish}
                disabled={isPublishing}
              />
              <Button
                title="← Back to Pricing Assistant"
                variant="outline"
                onPress={() => setStep('pricing')}
                disabled={isPublishing}
              />
            </>
          )}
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
  sectionCard: {
    gap: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  imagePreviewWrapper: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E5E7EB',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  enhancedBadgeOverlay: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
  },
  missingWarningText: {
    color: colors.danger,
    fontSize: 13,
    fontStyle: 'italic',
  },
  detailBlock: {
    gap: 4,
    marginTop: spacing.xs,
  },
  detailLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  detailValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  descriptionText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  tagRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '500',
  },
  keywordChip: {
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  keywordChipText: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '500',
  },
  pricingCard: {
    gap: spacing.sm,
    backgroundColor: '#FAF5EE',
    borderColor: '#E8D8C0',
    borderWidth: 1,
  },
  pricingDetailsContainer: {
    gap: spacing.sm,
  },
  priceHighlightRow: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E8D8C0',
    alignItems: 'center',
    gap: 2,
  },
  metaPriceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E8D8C0',
  },
  metaPriceCol: {
    flex: 1,
    minWidth: 100,
    gap: 2,
  },
  pricingNotice: {
    gap: 4,
    padding: spacing.xs,
  },
  pricingNoticeTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  pricingNoticeBody: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  priceHighlight: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: '800',
  },
  footerActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  // Success Card Styles
  successCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.md,
    backgroundColor: '#F7FDF9',
    borderColor: '#C6E8D2',
    borderWidth: 1,
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIconText: {
    color: '#FFF',
    fontSize: 32,
    fontWeight: '800',
  },
  successTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  successSubtitle: {
    color: colors.mutedText,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.md,
  },
  successMetaBox: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: spacing.md,
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  metaLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    color: colors.mutedText,
    fontSize: 13,
    fontWeight: '500',
  },
  metaValue: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  successActions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
