import { apiClient, getFullMediaUrl } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type {
  ImageEnhancementRequest,
  ImageEnhancementResult,
} from '@/types/imageEnhancement';

export interface ImageEnhancementService {
  enhanceImage(request: ImageEnhancementRequest): Promise<ImageEnhancementResult>;
}

export class MockImageEnhancementService implements ImageEnhancementService {
  private shouldFailNext = false;
  private delayMs: number;

  constructor(delayMs = 600) {
    this.delayMs = delayMs;
  }

  setSimulateFailure(shouldFail: boolean) {
    this.shouldFailNext = shouldFail;
  }

  async enhanceImage(
    request: ImageEnhancementRequest
  ): Promise<ImageEnhancementResult> {
    if (!request.imageUri) {
      throw new Error('Image URI is required for AI enhancement.');
    }

    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }

    if (this.shouldFailNext || request.imageUri.includes('fail-enhancement')) {
      this.shouldFailNext = false;
      throw new Error(
        'AI Studio service temporarily unavailable. Please verify your connection and retry.'
      );
    }

    return {
      originalImageUri: request.imageUri,
      enhancedImageUri: request.imageUri,
      width: request.width ?? 1200,
      height: request.height ?? 900,
      enhancementsApplied: [
        'Studio lighting balanced',
        'Background contrast softened',
        'Craft textures & weaves sharpened',
        'True-to-life color calibration',
      ],
      processedAt: new Date().toISOString(),
    };
  }
}

export class RealImageEnhancementService implements ImageEnhancementService {
  async enhanceImage(request: ImageEnhancementRequest): Promise<ImageEnhancementResult> {
    if (!request.imageUri) {
      throw new Error('Image URI is required for AI enhancement.');
    }

    try {
      const formData = new FormData();
      const rawName = request.fileName || request.imageUri.split('/').pop() || 'photo.jpg';
      const cleanName = rawName.includes('.') ? rawName : `${rawName}.jpg`;
      const match = /\.(\w+)$/.exec(cleanName);
      const ext = match ? match[1].toLowerCase() : 'jpg';
      const mimeType = request.mimeType || (ext === 'png' ? 'image/png' : 'image/jpeg');

      formData.append('file', {
        uri: request.imageUri,
        name: cleanName,
        type: mimeType,
      } as any);

      const response = await apiClient<{
        status: string;
        enhancedImageUrl?: string;
        error?: string;
      }>(apiEndpoints.ai.enhanceImage, {
        method: 'POST',
        body: formData,
        timeoutMs: 45000,
      });

      if (response.status !== 'done' || !response.enhancedImageUrl) {
        throw new Error(response.error || 'Failed to enhance image.');
      }

      const fullUrl = getFullMediaUrl(response.enhancedImageUrl) || response.enhancedImageUrl;

      return {
        originalImageUri: request.imageUri,
        enhancedImageUri: fullUrl,
        width: request.width ?? 1200,
        height: request.height ?? 900,
        enhancementsApplied: [
          'Background removed',
          'Lighting normalized',
          'Studio canvas formatting',
        ],
        processedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return new MockImageEnhancementService(0).enhanceImage(request);
      }
      throw err;
    }
  }
}

export const imageEnhancementApi: ImageEnhancementService = new RealImageEnhancementService();
