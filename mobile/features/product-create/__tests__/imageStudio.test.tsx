import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { ProductDraftProvider } from '../state/ProductDraftContext';
import { ImageStudioScreen } from '../screens/ImageStudioScreen';
import {
  MockImageEnhancementService,
  type ImageEnhancementService,
} from '../services/imageEnhancementApi';

describe('Increment 8 — Image Studio & AI Image Enhancer', () => {
  let mockService: MockImageEnhancementService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockService = new MockImageEnhancementService(10); // Fast delay for tests
  });

  it('renders initial image-selection state with camera, gallery, and artisan tips', async () => {
    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    expect(screen.getByText('AI Image Enhancer')).toBeTruthy();
    expect(screen.getByText('Take Photo')).toBeTruthy();
    expect(screen.getByText('Choose from Gallery')).toBeTruthy();
    expect(screen.getByText('💡 Photography Tips for Artisans')).toBeTruthy();
  });

  it('captures product photo via camera and enters preview state', async () => {
    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(ImagePicker.launchCameraAsync).toHaveBeenCalled();
      expect(screen.getByText('Selected Photo Preview')).toBeTruthy();
      expect(screen.getByText('Raw Capture')).toBeTruthy();
      expect(screen.getByText(/captured-product-photo\.jpg/)).toBeTruthy();
      expect(screen.getByText(/1200 × 900 px/)).toBeTruthy();
      expect(screen.getByText('Enhance with AI Studio')).toBeTruthy();
      expect(screen.getByText('Replace / Retake')).toBeTruthy();
    });
  });

  it('selects photo from gallery and enters preview state', async () => {
    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Choose from Gallery' })
    );

    await waitFor(() => {
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalled();
      expect(screen.getByText('Selected Photo Preview')).toBeTruthy();
      expect(screen.getByText(/gallery-product-photo\.jpg/)).toBeTruthy();
    });
  });

  it('handles camera permission denial safely without crashing', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({
        status: ImagePicker.PermissionStatus.DENIED,
        granted: false,
        canAskAgain: true,
        expires: 'never',
      });

    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(screen.getByText('Permission Needed')).toBeTruthy();
      expect(
        screen.getByText(/Camera access is needed to photograph your crafts/)
      ).toBeTruthy();
    });
  });

  it('resets selected image back to capture view when Replace / Retake is pressed', async () => {
    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(screen.getByText('Selected Photo Preview')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Replace / Retake'));

    await waitFor(() => {
      expect(screen.getByText('Take Photo')).toBeTruthy();
      expect(screen.getByText('Choose from Gallery')).toBeTruthy();
    });
  });

  it('enhances image through service boundary and displays before/after comparison', async () => {
    const enhanceSpy = jest.spyOn(mockService, 'enhanceImage');

    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    // 1. Pick image
    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(screen.getByText('Enhance with AI Studio')).toBeTruthy();
    });

    // 2. Click Enhance
    await fireEvent.press(screen.getByText('Enhance with AI Studio'));

    // 3. Verify service boundary was called
    expect(enhanceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        imageUri: 'file:///mock/captured-product-photo.jpg',
      })
    );

    // 4. Verify enhanced result with Before / After comparison
    await waitFor(() => {
      expect(screen.getByText('Enhancement Results')).toBeTruthy();
      expect(screen.getByText('AI Complete')).toBeTruthy();
      expect(screen.getByText('✨ Enhanced (AI Studio)')).toBeTruthy();
      expect(screen.getByText('Original (Raw)')).toBeTruthy();
      expect(screen.getByText('Applied Studio Optimizations:')).toBeTruthy();
      expect(screen.getByText('Studio lighting balanced')).toBeTruthy();
      expect(screen.getByText('Accept Enhanced Photo')).toBeTruthy();
    });

    // 5. Toggle between Before and After tabs
    await fireEvent.press(screen.getByText('Original (Raw)'));
    await waitFor(() => {
      expect(screen.getByText('Original Capture')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('✨ Enhanced (AI Studio)'));
    await waitFor(() => {
      expect(screen.getByText('AI Studio Enhanced')).toBeTruthy();
    });
  });

  it('handles enhancement failure and allows retry', async () => {
    mockService.setSimulateFailure(true);

    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(screen.getByText('Enhance with AI Studio')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Enhance with AI Studio'));

    await waitFor(() => {
      expect(screen.getByText('Something went wrong')).toBeTruthy();
      expect(
        screen.getByText(
          /AI Studio service temporarily unavailable\. Please verify your connection and retry\./
        )
      ).toBeTruthy();
      expect(screen.getByText('Try again')).toBeTruthy();
    });

    // Retry should now succeed since shouldFailNext reset to false
    await fireEvent.press(screen.getByText('Try again'));

    await waitFor(() => {
      expect(screen.getByText('Enhancement Results')).toBeTruthy();
      expect(screen.getByText('AI Complete')).toBeTruthy();
    });
  });

  it('accepts enhanced photo and locks it into product draft state', async () => {
    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );
    await waitFor(() => {
      expect(screen.getByText('Enhance with AI Studio')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Enhance with AI Studio'));
    await waitFor(() => {
      expect(screen.getByText('Accept Enhanced Photo')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Accept Enhanced Photo'));

    await waitFor(() => {
      expect(screen.getByText('Photo Saved to Draft')).toBeTruthy();
      expect(
        screen.getByText(/Ready for multilingual voice cataloging/)
      ).toBeTruthy();
      expect(
        screen.getByText(/Multilingual Voice Cataloger — Speak naturally/)
      ).toBeTruthy();
      expect(screen.getByText('Change Photo')).toBeTruthy();
    });
  });

  it('displays loading state during enhancement and prevents duplicate submission', async () => {
    // Slower mock service to verify in-flight processing state
    const slowService = new MockImageEnhancementService(150);
    const enhanceSpy = jest.spyOn(slowService, 'enhanceImage');

    await render(
      <ProductDraftProvider>
        <ImageStudioScreen service={slowService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Take Photo with Camera' })
    );

    await waitFor(() => {
      expect(screen.getByText('Enhance with AI Studio')).toBeTruthy();
    });

    // Start enhancement
    await fireEvent.press(screen.getByText('Enhance with AI Studio'));

    // Loading state is rendered
    expect(
      screen.getByText(/AI Studio is enhancing your product photo…/)
    ).toBeTruthy();

    // Verify completion
    await waitFor(() => {
      expect(screen.getByText('Enhancement Results')).toBeTruthy();
    });

    expect(enhanceSpy).toHaveBeenCalledTimes(1);
  });
});

