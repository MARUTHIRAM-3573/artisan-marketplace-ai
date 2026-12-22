import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  pricingApi,
  type PricingService,
} from '../services/pricingApi';
import { useProductDraft } from '../state/ProductDraftContext';

interface DynamicPricingScreenProps {
  pricingService?: PricingService;
}

export function DynamicPricingScreen({
  pricingService = pricingApi,
}: DynamicPricingScreenProps) {
  const {
    draft,
    setStep,
    startPricingCalculation,
    setPricingResult,
    setPricingError,
    acceptRecommendedPrice,
    setCustomFinalPrice,
  } = useProductDraft();

  const pricingDraft = draft.pricing;
  const imageDraft = draft.image;
  const catalogDraft = draft.catalog;

  const [materialCostInput, setMaterialCostInput] = useState(
    pricingDraft?.rawMaterialCost != null
      ? pricingDraft.rawMaterialCost.toString()
      : ''
  );
  const [laborCostInput, setLaborCostInput] = useState(
    pricingDraft?.laborCost != null ? pricingDraft.laborCost.toString() : ''
  );
  const [customPriceInput, setCustomPriceInput] = useState(
    pricingDraft?.finalPrice != null ? pricingDraft.finalPrice.toString() : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [customPriceError, setCustomPriceError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const isSubmittingRef = useRef(false);

  const displayImageUri = imageDraft?.enhancedUri ?? imageDraft?.originalUri;
  const hasCalculatedResult = Boolean(
    pricingDraft?.recommendedPrice && pricingDraft.suggestedRange
  );

  const handleCalculatePrice = async () => {
    if (isSubmittingRef.current || isCalculating) return;

    setValidationError(null);
    const materialCostNum = parseFloat(materialCostInput.trim());

    if (!materialCostInput.trim() || isNaN(materialCostNum) || materialCostNum <= 0) {
      setValidationError('Please enter a valid raw material cost greater than ₹0.');
      return;
    }

    let laborCostNum: number | undefined = undefined;
    if (laborCostInput.trim()) {
      const parsedLabor = parseFloat(laborCostInput.trim());
      if (isNaN(parsedLabor) || parsedLabor < 0) {
        setValidationError('Labor cost must be a non-negative number.');
        return;
      }
      laborCostNum = parsedLabor;
    }

    isSubmittingRef.current = true;
    setIsCalculating(true);
    startPricingCalculation();

    try {
      const result = await pricingService.calculatePrice({
        rawMaterialCost: materialCostNum,
        laborCost: laborCostNum,
        category: catalogDraft?.category,
        materials: catalogDraft?.materials,
        keywords: catalogDraft?.keywords,
        itemTitle: catalogDraft?.title.en,
      });

      setPricingResult(result, materialCostNum, laborCostNum);
      setCustomPriceInput(result.recommendedPrice.toString());
    } catch (err) {
      setPricingError(
        err instanceof Error
          ? err.message
          : 'Unable to calculate recommended price. Please try again.'
      );
    } finally {
      isSubmittingRef.current = false;
      setIsCalculating(false);
    }
  };

  const handleAcceptRecommended = () => {
    if (pricingDraft?.recommendedPrice) {
      acceptRecommendedPrice();
      setCustomPriceInput(pricingDraft.recommendedPrice.toString());
      setCustomPriceError(null);
    }
  };

  const handleApplyCustomPrice = () => {
    setCustomPriceError(null);
    const parsed = parseFloat(customPriceInput.trim());
    if (!customPriceInput.trim() || isNaN(parsed) || parsed <= 0) {
      setCustomPriceError('Please enter a valid price greater than ₹0.');
      return;
    }
    setCustomFinalPrice(parsed);
  };

  return (
    <Screen>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Badge label="Artisan Studio • Step 3 of 4" />
          <Text style={styles.title}>Dynamic Pricing Assistant</Text>
          <Text style={styles.subtitle}>
            Enter your raw material and labor costs. Our prototype AI evaluates
            your craftsmanship and recommends fair, competitive market pricing.
          </Text>
        </View>

        {/* 1. Craft Context Snapshot Card */}
        <Card style={styles.contextCard}>
          <View style={styles.contextRow}>
            {displayImageUri ? (
              <Image
                source={{ uri: displayImageUri }}
                style={styles.contextThumbnail}
                resizeMode="cover"
              />
            ) : null}
            <View style={styles.contextInfo}>
              <Badge
                label={catalogDraft?.category?.toUpperCase() || 'CRAFT ITEM'}
              />
              <Text style={styles.contextTitle} numberOfLines={1}>
                {catalogDraft?.title.en || 'Handmade Craft Piece'}
              </Text>
              {catalogDraft?.title.hi ? (
                <Text style={styles.contextSubtitle} numberOfLines={1}>
                  {catalogDraft.title.hi}
                </Text>
              ) : null}
            </View>
          </View>
        </Card>

        {/* 2. Cost Input Form Card */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Craft Production Costs</Text>
          <Text style={styles.sectionSubtitle}>
            Provide your direct expenses so the assistant can calculate fair
            artisan margins.
          </Text>

          {validationError ? (
            <View style={styles.validationErrorBox}>
              <Text style={styles.validationErrorText}>{validationError}</Text>
            </View>
          ) : null}

          {/* Raw Material Cost */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Raw Material Cost (₹) *</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.textInput}
                value={materialCostInput}
                onChangeText={(text) => {
                  setMaterialCostInput(text);
                  setValidationError(null);
                }}
                placeholder="e.g. 350"
                placeholderTextColor={colors.mutedText}
                keyboardType="numeric"
                accessibilityRole="none"
                accessibilityLabel="Raw Material Cost"
                testID="material-cost-input"
              />
            </View>
            <Text style={styles.inputHint}>
              Cost of yarn, clay, silk, pigments, metal, or wood used.
            </Text>
          </View>

          {/* Labor Cost */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Estimated Labor / Artisan Time (₹) (Optional)
            </Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.textInput}
                value={laborCostInput}
                onChangeText={(text) => {
                  setLaborCostInput(text);
                  setValidationError(null);
                }}
                placeholder="e.g. 200"
                placeholderTextColor={colors.mutedText}
                keyboardType="numeric"
                accessibilityRole="none"
                accessibilityLabel="Labor Cost"
                testID="labor-cost-input"
              />
            </View>
            <Text style={styles.inputHint}>
              Fair compensation for your hours of crafting and weaving.
            </Text>
          </View>

          {/* Submit Calculation Button */}
          <Button
            title={
              hasCalculatedResult
                ? '🔄 Recalculate Price Recommendation'
                : '📊 Calculate Recommended Price'
            }
            onPress={handleCalculatePrice}
            disabled={isCalculating || pricingDraft?.status === 'calculating'}
            testID="calculate-price-button"
          />
        </Card>

        {/* 3. In-flight Loading State */}
        {(isCalculating || pricingDraft?.status === 'calculating') && (
          <Card style={styles.processingCard}>
            <LoadingState message="Calculating fair price recommendation… Analyzing raw materials, labor, craft category benchmarks, and artisan margins." />
          </Card>
        )}

        {/* 4. Error State */}
        {pricingDraft?.status === 'failed' && (
          <Card style={styles.errorCard}>
            <ErrorState
              message={
                pricingDraft.error ??
                'Pricing calculation failed. Please check your connection and try again.'
              }
              onRetry={handleCalculatePrice}
            />
          </Card>
        )}

        {/* 5. Recommendation Result Card */}
        {hasCalculatedResult && (
          <Card style={styles.recommendationCard}>
            <View style={styles.recommendationHeaderRow}>
              <Text style={styles.recommendationHeaderTitle}>
                AI Pricing Recommendation
              </Text>
              <Badge label="Prototype Model" />
            </View>

            {/* Suggested Range */}
            <View style={styles.rangeBox}>
              <Text style={styles.rangeLabel}>Suggested Market Range</Text>
              <Text style={styles.rangeValue} testID="suggested-range-text">
                ₹{pricingDraft?.suggestedRange?.min} – ₹
                {pricingDraft?.suggestedRange?.max}
              </Text>
            </View>

            {/* Recommended Target Price */}
            <View style={styles.recommendedBox}>
              <Text style={styles.recommendedLabel}>
                Recommended Fair Price
              </Text>
              <Text
                style={styles.recommendedValue}
                testID="recommended-price-text"
              >
                ₹{pricingDraft?.recommendedPrice}
              </Text>
              <Text style={styles.recommendedSubtext}>
                Balances fair artisan earnings with buyer demand.
              </Text>
            </View>

            {/* AI Reasoning */}
            {pricingDraft?.reasoning ? (
              <View style={styles.reasoningBox}>
                <Text style={styles.reasoningLabel}>💡 Pricing Rationale</Text>
                <Text
                  style={styles.reasoningText}
                  testID="pricing-reasoning"
                >
                  {pricingDraft.reasoning}
                </Text>
              </View>
            ) : null}

            {/* Accept / Modify Controls */}
            <View style={styles.choiceSection}>
              <Text style={styles.choiceTitle}>Select or Adjust Your Final Price</Text>

              <Button
                title={`✓ Accept Recommended Price (₹${pricingDraft?.recommendedPrice})`}
                onPress={handleAcceptRecommended}
                variant="primary"
                testID="accept-price-button"
              />

              <View style={styles.modifyRow}>
                <View style={styles.modifyInputWrapper}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <TextInput
                    style={styles.modifyTextInput}
                    value={customPriceInput}
                    onChangeText={(text) => {
                      setCustomPriceInput(text);
                      setCustomPriceError(null);
                    }}
                    placeholder="Enter custom price"
                    placeholderTextColor={colors.mutedText}
                    keyboardType="numeric"
                    accessibilityLabel="Custom Final Price"
                    testID="custom-price-input"
                  />
                </View>
                <Button
                  title="Apply Custom"
                  variant="outline"
                  onPress={handleApplyCustomPrice}
                  testID="apply-custom-price-button"
                />
              </View>

              {customPriceError ? (
                <Text style={styles.customPriceErrorText}>
                  {customPriceError}
                </Text>
              ) : null}

              {/* Final Price Confirmation Banner */}
              {pricingDraft?.finalPrice != null ? (
                <View style={styles.finalPriceBanner}>
                  <Text style={styles.finalPriceLabel}>
                    Selected Listing Price:
                  </Text>
                  <Text
                    style={styles.finalPriceValue}
                    testID="final-price-text"
                  >
                    ₹{pricingDraft.finalPrice}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        )}

        {/* Footer Navigation Actions */}
        <View style={styles.footerActions}>
          {hasCalculatedResult && pricingDraft?.finalPrice != null ? (
            <Button
              title="Continue to Review & Publish →"
              onPress={() => setStep('review')}
            />
          ) : null}

          <Button
            title="← Back to Voice Cataloger"
            variant="outline"
            onPress={() => setStep('voice')}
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
  contextCard: {
    backgroundColor: '#F9FAFB',
    borderColor: colors.border,
    borderWidth: 1,
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  contextThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  contextInfo: {
    flex: 1,
    gap: 2,
  },
  contextTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  contextSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  validationErrorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: spacing.sm,
  },
  validationErrorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  inputGroup: {
    gap: 4,
  },
  inputLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
  },
  currencySymbol: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginRight: 4,
  },
  textInput: {
    flex: 1,
    height: 44,
    color: colors.text,
    fontSize: 15,
  },
  inputHint: {
    color: colors.mutedText,
    fontSize: 12,
  },
  processingCard: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  errorCard: {
    padding: spacing.sm,
  },
  recommendationCard: {
    gap: spacing.md,
    backgroundColor: '#FAF5EE',
    borderColor: '#E8D8C0',
    borderWidth: 1.5,
  },
  recommendationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recommendationHeaderTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  rangeBox: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E8D8C0',
    alignItems: 'center',
    gap: 2,
  },
  rangeLabel: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  rangeValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  recommendedBox: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    gap: 4,
  },
  recommendedLabel: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  recommendedValue: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: '800',
  },
  recommendedSubtext: {
    color: colors.mutedText,
    fontSize: 12,
    textAlign: 'center',
  },
  reasoningBox: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E8D8C0',
    gap: 4,
  },
  reasoningLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  reasoningText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 18,
  },
  choiceSection: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  choiceTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  modifyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  modifyInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
  },
  modifyTextInput: {
    flex: 1,
    height: 40,
    color: colors.text,
    fontSize: 14,
  },
  customPriceErrorText: {
    color: colors.danger,
    fontSize: 12,
  },
  finalPriceBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E7F3E9',
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: '#86EFAC',
    marginTop: spacing.xs,
  },
  finalPriceLabel: {
    color: '#166534',
    fontSize: 14,
    fontWeight: '700',
  },
  finalPriceValue: {
    color: '#166534',
    fontSize: 20,
    fontWeight: '800',
  },
  footerActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
