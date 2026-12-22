import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { ProductDraftProvider, useProductDraft } from '../state/ProductDraftContext';
import { ReviewPublishScreen } from '../screens/ReviewPublishScreen';
import {
  MockProductPublishService,
  type ProductPublishService,
} from '../services/productPublishApi';

function SeededReviewPublish({
  publishService,
  omitImage = false,
  omitTitles = false,
  withPricing = false,
  onDraftChange,
}: {
  publishService: ProductPublishService;
  omitImage?: boolean;
  omitTitles?: boolean;
  withPricing?: boolean;
  onDraftChange?: (draft: any) => void;
}) {
  const { selectImage, acceptEnhancedImage, setGeneratedCatalog, draft } =
    useProductDraft();

  useEffect(() => {
    if (!omitImage) {
      selectImage({
        uri: 'file:///mock/enhanced-craft-vase.jpg',
        fileName: 'craft-vase.jpg',
      });
      acceptEnhancedImage();
    }

    if (!omitTitles) {
      setGeneratedCatalog({
        recognizedText: 'Ye blue pottery vase hai',
        title: {
          en: 'Handmade Blue Pottery Floral Vase',
          hi: 'हस्तनिर्मित ब्लू पॉटरी पुष्प फूलदान',
        },
        description: {
          en: 'Traditional Jaipur blue pottery decorative vase hand-painted with cobalt dye.',
          hi: 'पारंपरिक जयपुर ब्लू पॉटरी सजावटी फूलदान जो कोबाल्ट रंग से हाथ से रंगा गया है।',
        },
        category: 'pottery',
        materials: ['Quartz Powder', 'Glass', 'Natural Dyes'],
        keywords: ['bluepottery', 'jaipurcraft', 'vase'],
        detectedLanguage: 'hi-IN (Hindi)',
      });
    }
  }, [omitImage, omitTitles, selectImage, acceptEnhancedImage, setGeneratedCatalog]);

  useEffect(() => {
    onDraftChange?.(draft);
  }, [draft, onDraftChange]);

  return (
    <View style={{ flex: 1 }}>
      <ReviewPublishScreen publishService={publishService} />
      <Text testID="current-step">{draft.step}</Text>
      <Text testID="published-status">{draft.published?.status ?? 'none'}</Text>
    </View>
  );
}

describe('Increment 11 — Review + Publish Flow', () => {
  let mockPublishService: MockProductPublishService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPublishService = new MockProductPublishService(10); // Fast test response
  });

  afterEach(() => {
    cleanup();
  });

  it('1. renders accepted product photo in review screen', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    expect(screen.getByText('Review & Publish')).toBeTruthy();
    expect(screen.getByText('Product Photo')).toBeTruthy();
    const image = screen.getByTestId('review-product-image');
    expect(image.props.source.uri).toBe('file:///mock/enhanced-craft-vase.jpg');
  });

  it('2. renders all AI-generated bilingual catalog fields (titles, descriptions, category, materials, keywords)', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    expect(
      screen.getByText('Handmade Blue Pottery Floral Vase')
    ).toBeTruthy();
    expect(
      screen.getByText('हस्तनिर्मित ब्लू पॉटरी पुष्प फूलदान')
    ).toBeTruthy();
    expect(
      screen.getByText(/Traditional Jaipur blue pottery decorative vase/)
    ).toBeTruthy();
    expect(
      screen.getByText(/पारंपरिक जयपुर ब्लू पॉटरी सजावटी फूलदान/)
    ).toBeTruthy();
    expect(screen.getByText('POTTERY')).toBeTruthy();
    expect(screen.getByText('Quartz Powder')).toBeTruthy();
    expect(screen.getByText('Glass')).toBeTruthy();
    expect(screen.getByText('#bluepottery')).toBeTruthy();
    expect(screen.getByText('#jaipurcraft')).toBeTruthy();
  });

  it('3. allows artisan to navigate back to edit details (Step 2 Voice Catalog)', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    const editButton = screen.getByText('Edit Details');
    await fireEvent.press(editButton);

    await waitFor(() => {
      expect(screen.getByTestId('current-step').props.children).toBe('voice');
    });
  });

  it('4. handles missing pricing gracefully without breaking', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    expect(screen.getByText('Pricing Details')).toBeTruthy();
    expect(screen.getByText('No Pricing Established')).toBeTruthy();
    expect(
      screen.getByText(/Pricing was not finalized via the Dynamic Pricing Assistant/)
    ).toBeTruthy();
    expect(screen.getByText('Set Product Price')).toBeTruthy();
  });

  it('5. enforces publish validation when required image or titles are missing', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish
          publishService={mockPublishService}
          omitImage={true}
        />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(
        screen.getByText('A product photo is required to publish.')
      ).toBeTruthy();
    });
  });

  it('6. shows publishing processing state when publishing is in progress', async () => {
    const slowPublishService = new MockProductPublishService(100);

    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={slowPublishService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(
        screen.getByText('Publishing product to marketplace...')
      ).toBeTruthy();
    });

    await waitFor(() => {
      expect(screen.getByText('Product Published!')).toBeTruthy();
    });
  });

  it('7. prevents duplicate publish submissions while in-flight', async () => {
    const slowPublishService = new MockProductPublishService(50);
    const publishSpy = jest.spyOn(slowPublishService, 'publishProduct');

    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={slowPublishService} />
      </ProductDraftProvider>
    );

    const publishBtn = screen.getByText('Publish Product Listing');
    await fireEvent.press(publishBtn);
    await fireEvent.press(publishBtn);

    await waitFor(() => {
      expect(screen.getByText('Product Published!')).toBeTruthy();
    });

    expect(publishSpy).toHaveBeenCalledTimes(1);
  });

  it('8. executes successful mock publish and renders published confirmation card with product ID', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(screen.getByText('Product Published!')).toBeTruthy();
      expect(
        screen.getByText(
          'Your handmade craft listing has been published to the artisan marketplace.'
        )
      ).toBeTruthy();
      expect(screen.getByTestId('published-product-id')).toBeTruthy();
      expect(screen.getByText('Active Listing')).toBeTruthy();
      expect(screen.getByText('Create Another Product')).toBeTruthy();
      expect(screen.getByText('Browse Marketplace')).toBeTruthy();
    });
  });

  it('9. handles publish failure and allows retry', async () => {
    mockPublishService.setSimulateFailure(true);

    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Server encountered an issue publishing your listing. Please retry.'
        )
      ).toBeTruthy();
      expect(screen.getByText('Try again')).toBeTruthy();
    });

    // Retry succeeds
    await fireEvent.press(screen.getByText('Try again'));

    await waitFor(() => {
      expect(screen.getByText('Product Published!')).toBeTruthy();
    });
  });

  it('10. records published state in ProductDraftContext and marks status as published', async () => {
    await render(
      <ProductDraftProvider>
        <SeededReviewPublish publishService={mockPublishService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByText('Publish Product Listing'));

    await waitFor(() => {
      expect(screen.getByTestId('current-step').props.children).toBe('published');
      expect(screen.getByTestId('published-status').props.children).toBe('published');
    });
  });
});
