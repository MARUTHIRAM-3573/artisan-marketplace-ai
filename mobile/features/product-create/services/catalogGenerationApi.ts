import { apiClient } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type {
  GenerateCatalogRequest,
  GenerateCatalogResult,
} from '@/types/catalog';

export interface CatalogGenerationService {
  generateCatalog(
    request: GenerateCatalogRequest
  ): Promise<GenerateCatalogResult>;
}

export class MockCatalogGenerationService implements CatalogGenerationService {
  private shouldFailNext = false;
  private delayMs: number;

  constructor(delayMs = 600) {
    this.delayMs = delayMs;
  }

  setSimulateFailure(shouldFail: boolean) {
    this.shouldFailNext = shouldFail;
  }

  async generateCatalog(
    request: GenerateCatalogRequest
  ): Promise<GenerateCatalogResult> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }

    if (this.shouldFailNext || request.audioUri?.includes('fail-catalog')) {
      this.shouldFailNext = false;
      throw new Error(
        'Speech recognition service timed out. Please check your connection and try again.'
      );
    }

    return {
      recognizedText:
        'यह शुद्ध रेशम की हाथ से बुनी हुई साड़ी है जिसमें पारंपरिक बनारसी ज़री का काम किया गया है। प्राकृतिक रंगों का इस्तेमाल है।',
      title: {
        en: 'Handcrafted Pure Silk Banarasi Saree',
        hi: 'हस्तनिर्मित शुद्ध रेशम बनारसी साड़ी',
      },
      description: {
        en: 'Exquisite handwoven Banarasi silk saree featuring delicate gold zari motifs and ornate floral borders, handcrafted on traditional wooden pit looms.',
        hi: 'पारंपरिक लकड़ी के हथकरघे पर तैयार, सुनहरी ज़री रूपांकनों और अलंकृत पुष्प बॉर्डर के साथ उत्कृष्ट हाथ से बुनी गई बनारसी रेशमी साड़ी।',
      },
      category: 'textiles',
      materials: ['Pure Mulberry Silk', 'Fine Gold Zari', 'Organic Dyes'],
      keywords: [
        'banarasi',
        'silk',
        'handloom',
        'saree',
        'zari',
        'traditional',
        'wedding',
      ],
      detectedLanguage: 'hi-IN (Hindi)',
    };
  }
}

interface BackendVoiceCatalogResponse {
  status: string;
  recognizedText?: string;
  catalog?: {
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    category: string;
    materials: string[];
    keywords: string[];
  };
  error?: string;
}

export class RealCatalogGenerationService implements CatalogGenerationService {
  async generateCatalog(request: GenerateCatalogRequest): Promise<GenerateCatalogResult> {
    if (!request.audioUri) {
      throw new Error('Audio recording is required for voice catalog generation.');
    }

    try {
      const formData = new FormData();
      const rawName = request.audioUri.split('/').pop() || 'recording.m4a';
      const cleanName = rawName.includes('.') ? rawName : `${rawName}.m4a`;
      const match = /\.(\w+)$/.exec(cleanName);
      const ext = match ? match[1].toLowerCase() : 'm4a';
      const mimeType = ext === 'wav' ? 'audio/wav' : ext === 'mp3' ? 'audio/mpeg' : 'audio/m4a';

      formData.append('file', {
        uri: request.audioUri,
        name: cleanName,
        type: mimeType,
      } as any);

      const response = await apiClient<BackendVoiceCatalogResponse>(apiEndpoints.ai.voiceCatalog, {
        method: 'POST',
        body: formData,
        timeoutMs: 60000,
      });

      if (response.status !== 'done' || !response.catalog) {
        throw new Error(response.error || 'Failed to generate catalog from voice recording.');
      }

      return {
        recognizedText: response.recognizedText || '',
        title: {
          en: response.catalog.titleEn || '',
          hi: response.catalog.titleHi || '',
        },
        description: {
          en: response.catalog.descriptionEn || '',
          hi: response.catalog.descriptionHi || '',
        },
        category: response.catalog.category || 'craft',
        materials: response.catalog.materials || [],
        keywords: response.catalog.keywords || [],
        detectedLanguage: 'hi-IN / en-IN',
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return new MockCatalogGenerationService(0).generateCatalog(request);
      }
      throw err;
    }
  }
}

export const catalogGenerationApi: CatalogGenerationService = new RealCatalogGenerationService();
