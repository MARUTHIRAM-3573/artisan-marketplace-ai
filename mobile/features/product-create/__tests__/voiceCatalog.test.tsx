import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  requestRecordingPermissionsAsync,
  useAudioRecorder,
  createAudioPlayer,
  RecordingPresets,
} from 'expo-audio';
import { ProductDraftProvider, useProductDraft } from '../state/ProductDraftContext';
import { VoiceCatalogScreen } from '../screens/VoiceCatalogScreen';
import {
  MockCatalogGenerationService,
  type CatalogGenerationService,
} from '../services/catalogGenerationApi';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

// Helper component to initialize draft with an accepted image
function SeededVoiceCatalog({
  service,
  onDraftChange,
}: {
  service: CatalogGenerationService;
  onDraftChange?: (draft: any) => void;
}) {
  const { selectImage, acceptEnhancedImage, draft } = useProductDraft();

  useEffect(() => {
    selectImage({
      uri: 'file:///mock/enhanced-artisan-pot.jpg',
      fileName: 'artisan-pot.jpg',
    });
    acceptEnhancedImage();
  }, [selectImage, acceptEnhancedImage]);

  useEffect(() => {
    onDraftChange?.(draft);
  }, [draft, onDraftChange]);

  return (
    <View style={{ flex: 1 }}>
      <VoiceCatalogScreen service={service} />
      <Text testID="current-step">{draft.step}</Text>
      <Text testID="catalog-status">{draft.catalog?.status ?? 'none'}</Text>
    </View>
  );
}

describe('Increment 9 — Multilingual Voice Auto-Cataloger', () => {
  let mockService: MockCatalogGenerationService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockService = new MockCatalogGenerationService(10); // Fast response for tests
  });

  afterEach(() => {
    cleanup();
  });

  it('1. renders Voice Catalog initial state with accepted photo snapshot and voice instructions', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    expect(screen.getByText('Multilingual Voice Cataloger')).toBeTruthy();
    expect(screen.getByLabelText('Start Voice Recording')).toBeTruthy();
    expect(screen.getByText('Tap to Start Recording')).toBeTruthy();
    expect(screen.getByText('Step 1 Photo Ready')).toBeTruthy();
    expect(screen.getByText('artisan-pot.jpg')).toBeTruthy();
    expect(screen.getByText(/Record a short voice note describing your handmade craft/)).toBeTruthy();
  });

  it('2. handles microphone permission denial gracefully without crashing', async () => {
    (requestRecordingPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: 'denied',
      granted: false,
      canAskAgain: true,
      expires: 'never',
    });

    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));

    await waitFor(() => {
      expect(
        screen.getByText(
          'Microphone permission is required to record your craft description. Please grant access to continue.'
        )
      ).toBeTruthy();
      expect(screen.getByText('Try Again')).toBeTruthy();
    });
  });

  it('3. starts voice recording and updates UI state to recording', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));

    await waitFor(() => {
      const mockRecorder = (useAudioRecorder as jest.Mock).mock.results[0]?.value;
      expect(mockRecorder.prepareToRecordAsync).toHaveBeenCalled();
      expect(mockRecorder.record).toHaveBeenCalled();
      expect(screen.getByText('Stop Recording')).toBeTruthy();
      expect(screen.getByText(/Listening… Speak clearly about your craft piece/)).toBeTruthy();
    });
  });

  it('4. stops voice recording and transitions to recorded preview state', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    // Start
    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());

    // Stop
    await fireEvent.press(screen.getByText('Stop Recording'));

    await waitFor(() => {
      expect(screen.getByText('Voice Recording Captured')).toBeTruthy();
      expect(screen.getByText('▶ Replay Voice')).toBeTruthy();
      expect(screen.getByText('🔄 Re-record')).toBeTruthy();
      expect(screen.getByText('✨ Generate Catalog with AI')).toBeTruthy();
    });
  });

  it('5. replays recorded audio note via sound player', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await waitFor(() => expect(screen.getByText('▶ Replay Voice')).toBeTruthy());

    await fireEvent.press(screen.getByText('▶ Replay Voice'));

    await waitFor(() => {
      expect(createAudioPlayer).toHaveBeenCalledWith({
        uri: 'file:///mock/recorded-craft-audio.m4a',
      });
      const mockPlayer = (createAudioPlayer as jest.Mock).mock.results[0]?.value;
      expect(mockPlayer.play).toHaveBeenCalled();
    });
  });

  it('6. discards recorded voice note and resets to idle recording state on re-record', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await waitFor(() => expect(screen.getByText('🔄 Re-record')).toBeTruthy());

    await fireEvent.press(screen.getByText('🔄 Re-record'));

    await waitFor(() => {
      expect(screen.getByLabelText('Start Voice Recording')).toBeTruthy();
    });
  });

  it('7. submits recording to generate catalog and enters processing state', async () => {
    const slowService = new MockCatalogGenerationService(200);

    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={slowService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await waitFor(() => expect(screen.getByText('✨ Generate Catalog with AI')).toBeTruthy());

    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    // 8. Processing state
    await waitFor(() => {
      expect(
        screen.getByText(
          /AI is transcribing voice & generating bilingual catalog descriptions/
        )
      ).toBeTruthy();
    });
  });

  it('9. successfully generates bilingual catalog and recognized transcript', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    await waitFor(() => {
      expect(screen.getByText(/Recognized Voice Transcript/)).toBeTruthy();
      expect(screen.getByDisplayValue('Handcrafted Pure Silk Banarasi Saree')).toBeTruthy();
      expect(screen.getByDisplayValue('हस्तनिर्मित शुद्ध रेशम बनारसी साड़ी')).toBeTruthy();
      expect(screen.getByText('Continue to Pricing Assistant →')).toBeTruthy();
    });
  });

  it('10. allows editing generated catalog fields (title, description, materials, keywords)', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    await waitFor(() => {
      expect(screen.getByDisplayValue('Handcrafted Pure Silk Banarasi Saree')).toBeTruthy();
    });

    // Edit English Title
    const titleInput = screen.getByDisplayValue('Handcrafted Pure Silk Banarasi Saree');
    fireEvent.changeText(titleInput, 'Custom Hand-Painted Clay Pot');

    await waitFor(() => {
      expect(screen.getByDisplayValue('Custom Hand-Painted Clay Pot')).toBeTruthy();
    });
  });

  it('11. handles catalog generation failure with retry option', async () => {
    mockService.setSimulateFailure(true);

    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    await waitFor(() => {
      expect(screen.getByText('Try again')).toBeTruthy();
    });

    // Retry succeeds
    await fireEvent.press(screen.getByText('Try again'));

    await waitFor(() => {
      expect(screen.getByDisplayValue('Handcrafted Pure Silk Banarasi Saree')).toBeTruthy();
    });
  });

  it('12. respects CatalogGenerationService abstraction boundary', async () => {
    const customService: CatalogGenerationService = {
      generateCatalog: jest.fn().mockResolvedValue({
        recognizedText: 'Ye ek sundar brass diya hai',
        title: { en: 'Handcrafted Brass Diya', hi: 'हस्तनिर्मित पीतल का दीया' },
        description: {
          en: 'Traditional puja brass oil lamp.',
          hi: 'पारंपरिक पूजा पीतल का तेल का दीपक।',
        },
        category: 'metalcraft',
        materials: ['Brass', 'Copper'],
        keywords: ['diya', 'brass', 'puja'],
      }),
    };

    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={customService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    await waitFor(() => {
      expect(customService.generateCatalog).toHaveBeenCalledWith({
        audioUri: 'file:///mock/recorded-craft-audio.m4a',
        imageUri: 'file:///mock/enhanced-artisan-pot.jpg',
      });
      expect(screen.getByDisplayValue('Handcrafted Brass Diya')).toBeTruthy();
    });
  });

  it('13. stores catalog data in ProductDraftContext and navigates to pricing step', async () => {
    await render(
      <ProductDraftProvider>
        <SeededVoiceCatalog service={mockService} />
      </ProductDraftProvider>
    );

    await fireEvent.press(screen.getByLabelText('Start Voice Recording'));
    await waitFor(() => expect(screen.getByText('Stop Recording')).toBeTruthy());
    await fireEvent.press(screen.getByText('Stop Recording'));
    await fireEvent.press(screen.getByText('✨ Generate Catalog with AI'));

    await waitFor(() => {
      expect(screen.getByText('Continue to Pricing Assistant →')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Continue to Pricing Assistant →'));

    await waitFor(() => {
      expect(screen.getByTestId('current-step').props.children).toBe('pricing');
    });
  });
});
