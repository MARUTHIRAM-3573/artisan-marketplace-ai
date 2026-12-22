import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { ProductDraftProvider, useProductDraft } from '../state/ProductDraftContext';
import { DynamicPricingScreen } from '../screens/DynamicPricingScreen';
import { ReviewPublishScreen } from '../screens/ReviewPublishScreen';
import {
  MockPricingService,
  type PricingService,
} from '../services/pricingApi';
import type { ProductPublishService } from '../services/productPublishApi';

import type { ProductDraft } from '@/types/imageEnhancement';

const mockSeedDraft: ProductDraft = {
  step: 'pricing',
  image: {
    originalUri: 'file:///mock/enhanced-artisan-pot.jpg',
    enhancedUri: 'file:///mock/enhanced-artisan-pot.jpg',
    status: 'accepted',
    fileName: 'artisan-pot.jpg',
  },
  catalog: {
    status: 'generated',
    recognizedText: 'Ye ek mitti ka sundar hand-painted pot hai',
    title: {
      en: 'Handcrafted Terracotta Clay Pot',
      hi: 'हस्तनिर्मित टेराकोटा मिट्टी का बर्तन',
    },
    description: {
      en: 'Traditional handmade clay pot with terracotta finish.',
      hi: 'पारंपरिक हस्तनिर्मित मिट्टी का बर्तन।',
    },
    category: 'pottery',
    materials: ['Clay', 'Terracotta', 'Natural Pigments'],
    keywords: ['pottery', 'clay', 'terracotta'],
  },
};

const mockSeedReviewDraft: ProductDraft = {
  ...mockSeedDraft,
  step: 'review',
  pricing: {
    status: 'calculated',
    rawMaterialCost: 500,
    laborCost: 150,
    recommendedPrice: 950,
    finalPrice: 950,
    suggestedRange: { min: 800, max: 1100 },
    reasoning: 'Calculated from ₹500 materials and pottery benchmarks.',
    calculatedAt: '2026-09-11T12:00:00Z',
  },
};

// Helper component that wraps DynamicPricingScreen
function SeededPricingFlow({
  pricingService,
  onDraftChange,
}: {
  pricingService: PricingService;
  onDraftChange?: (draft: any) => void;
}) {
  const { draft } = useProductDraft();

  useEffect(() => {
    onDraftChange?.(draft);
  }, [draft, onDraftChange]);

  return (
    <View style={{ flex: 1 }}>
      <DynamicPricingScreen pricingService={pricingService} />
      <Text testID="current-step">{draft.step}</Text>
      <Text testID="pricing-status">{draft.pricing?.status ?? 'none'}</Text>
      <Text testID="stored-final-price">{draft.pricing?.finalPrice ?? 'none'}</Text>
    </View>
  );
}

// Helper component for testing review & publish consuming pricing
function SeededReviewFlow({
  publishService,
}: {
  pricingService?: PricingService;
  publishService: ProductPublishService;
}) {
  return <ReviewPublishScreen publishService={publishService} />;
}

describe('Phase 10 — Dynamic Pricing Assistant', () => {
  let mockPricingService: MockPricingService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPricingService = new MockPricingService(10); // Fast response for tests
  });

  afterEach(() => {
    cleanup();
  });

  it('1. renders initial pricing screen with craft context and cost inputs', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    expect(screen.getByText('Dynamic Pricing Assistant')).toBeTruthy();
    expect(screen.getByText('Craft Production Costs')).toBeTruthy();
    expect(screen.getByText('Handcrafted Terracotta Clay Pot')).toBeTruthy();
    expect(screen.getByTestId('material-cost-input')).toBeTruthy();
    expect(screen.getByTestId('labor-cost-input')).toBeTruthy();
    expect(screen.getByTestId('calculate-price-button')).toBeTruthy();
  });

  it('2. validates required material cost (empty input prevents submission)', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    // Calculate with empty input
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(
        screen.getByText('Please enter a valid raw material cost greater than ₹0.')
      ).toBeTruthy();
    });
  });

  it('3. handles invalid/negative/zero cost values gracefully', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    // Enter 0
    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '0');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    expect(
      screen.getByText('Please enter a valid raw material cost greater than ₹0.')
    ).toBeTruthy();

    // Enter negative labor cost
    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '400');
    await fireEvent.changeText(screen.getByTestId('labor-cost-input'), '-50');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    expect(
      screen.getByText('Labor cost must be a non-negative number.')
    ).toBeTruthy();
  });

  it('4. submits pricing request with valid material and labor costs', async () => {
    const calculateSpy = jest.spyOn(mockPricingService, 'calculatePrice');

    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.changeText(screen.getByTestId('labor-cost-input'), '200');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(calculateSpy).toHaveBeenCalledWith({
        rawMaterialCost: 500,
        laborCost: 200,
        category: 'pottery',
        materials: ['Clay', 'Terracotta', 'Natural Pigments'],
        keywords: ['pottery', 'clay', 'terracotta'],
        itemTitle: 'Handcrafted Terracotta Clay Pot',
      });
    });
  });

  it('5. renders in-flight loading state while calculation is processing', async () => {
    const slowPricingService = new MockPricingService(200);

    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={slowPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    // Loading state message appears
    await waitFor(() => {
      expect(
        screen.getByText(/Calculating fair price recommendation/i)
      ).toBeTruthy();
    });
  });

  it('6. prevents duplicate pricing submissions while calculating', async () => {
    const slowPricingService = new MockPricingService(150);
    const calculateSpy = jest.spyOn(slowPricingService, 'calculatePrice');

    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={slowPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '600');

    // Press twice quickly
    await fireEvent.press(screen.getByTestId('calculate-price-button'));
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(calculateSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('7. renders successful pricing recommendation result', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(screen.getByText('AI Pricing Recommendation')).toBeTruthy();
      expect(screen.getByText('Suggested Market Range')).toBeTruthy();
      expect(screen.getByText('Recommended Fair Price')).toBeTruthy();
    });
  });

  it('8. renders suggested price range correctly', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      const rangeText = screen.getByTestId('suggested-range-text').props.children;
      expect(rangeText.join('')).toMatch(/₹\d+\s*–\s*₹\d+/);
    });
  });

  it('9. renders recommended price correctly', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      const recommendedText = screen.getByTestId('recommended-price-text').props.children;
      expect(recommendedText.join('')).toMatch(/₹\d+/);
    });
  });

  it('10. renders AI reasoning / rationale', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.changeText(screen.getByTestId('labor-cost-input'), '150');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      const reasoning = screen.getByTestId('pricing-reasoning').props.children;
      expect(reasoning).toContain('₹500 material cost');
      expect(reasoning).toContain('₹150 estimated labor');
      expect(reasoning).toContain('Pottery');
    });
  });

  it('11. allows artisan to accept recommended price', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(screen.getByTestId('accept-price-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('accept-price-button'));

    await waitFor(() => {
      expect(screen.getByTestId('final-price-text')).toBeTruthy();
      expect(screen.getByText('Continue to Review & Publish →')).toBeTruthy();
    });
  });

  it('12. allows artisan to manually modify the final price', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(screen.getByTestId('custom-price-input')).toBeTruthy();
    });

    // Enter custom price ₹1250
    await fireEvent.changeText(screen.getByTestId('custom-price-input'), '1250');
    await fireEvent.press(screen.getByTestId('apply-custom-price-button'));

    await waitFor(() => {
      expect(screen.getByTestId('final-price-text').props.children.join('')).toBe('₹1250');
      expect(screen.getByTestId('stored-final-price').props.children).toBe(1250);
    });
  });

  it('13. handles pricing service failure gracefully', async () => {
    mockPricingService.setSimulateFailure(true);

    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(
        screen.getByText('Pricing assistant service temporarily unavailable. Please try again.')
      ).toBeTruthy();
      expect(screen.getByText('Try again')).toBeTruthy();
    });
  });

  it('14. allows retry after calculation failure', async () => {
    mockPricingService.setSimulateFailure(true);

    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(screen.getByText('Try again')).toBeTruthy();
    });

    // Disable failure and retry
    mockPricingService.setSimulateFailure(false);
    await fireEvent.press(screen.getByText('Try again'));

    await waitFor(() => {
      expect(screen.getByText('AI Pricing Recommendation')).toBeTruthy();
    });
  });

  it('15. persists pricing data in ProductDraftContext and navigates to review step', async () => {
    await render(
      <ProductDraftProvider initialDraft={mockSeedDraft}>
        <SeededPricingFlow pricingService={mockPricingService} />
      </ProductDraftProvider>
    );

    await fireEvent.changeText(screen.getByTestId('material-cost-input'), '500');
    await fireEvent.press(screen.getByTestId('calculate-price-button'));

    await waitFor(() => {
      expect(screen.getByText('Continue to Review & Publish →')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Continue to Review & Publish →'));

    await waitFor(() => {
      expect(screen.getByTestId('current-step').props.children).toBe('review');
    });
  });

  it('16. ReviewPublishScreen consumes and displays actual pricing details', async () => {
    const mockPublishService: ProductPublishService = {
      publishProduct: jest.fn().mockResolvedValue({
        productId: 'pub-test-1',
        publishedAt: '2026-09-11T12:00:00Z',
        status: 'published',
      }),
    };

    await render(
      <ProductDraftProvider initialDraft={mockSeedReviewDraft}>
        <SeededReviewFlow
          pricingService={mockPricingService}
          publishService={mockPublishService}
        />
      </ProductDraftProvider>
    );

    expect(screen.getByText('Pricing Details')).toBeTruthy();
    expect(screen.getByTestId('review-final-price').props.children.join('')).toBe('₹950');
    expect(screen.getByTestId('review-material-cost').props.children.join('')).toBe('₹500');
    expect(screen.getByTestId('review-labor-cost').props.children.join('')).toBe('₹150');
    expect(screen.getByTestId('review-suggested-range').props.children.join('')).toBe('₹800 – ₹1100');
    expect(screen.getByTestId('review-recommended-price').props.children.join('')).toBe('₹950');
    expect(screen.getByTestId('review-pricing-reasoning').props.children).toContain('₹500 materials');
  });

  it('17. publish submission includes final price from pricing assistant', async () => {
    const publishSpy = jest.fn().mockResolvedValue({
      productId: 'pub-test-2',
      publishedAt: '2026-09-11T12:00:00Z',
      status: 'published',
    });
    const mockPublishService: ProductPublishService = {
      publishProduct: publishSpy,
    };

    await render(
      <ProductDraftProvider initialDraft={mockSeedReviewDraft}>
        <SeededReviewFlow
          pricingService={mockPricingService}
          publishService={mockPublishService}
        />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(publishSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          price: 950,
        })
      );
      expect(screen.getByText('Product Published!')).toBeTruthy();
    });
  });
});
