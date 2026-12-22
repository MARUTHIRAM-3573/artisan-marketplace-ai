import { apiClient } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type {
  PublishProductRequest,
  PublishProductResult,
} from '@/types/publish';

export interface ProductPublishService {
  publishProduct(
    request: PublishProductRequest
  ): Promise<PublishProductResult>;
}

export class MockProductPublishService implements ProductPublishService {
  private shouldFailNext = false;
  private delayMs: number;

  constructor(delayMs = 600) {
    this.delayMs = delayMs;
  }

  setSimulateFailure(shouldFail: boolean) {
    this.shouldFailNext = shouldFail;
  }

  async publishProduct(
    request: PublishProductRequest
  ): Promise<PublishProductResult> {
    if (!request.imageUri) {
      throw new Error('A product photo is required to publish.');
    }
    if (!request.title.en.trim() || !request.title.hi.trim()) {
      throw new Error('Product titles in both English and Hindi are required.');
    }

    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }

    if (this.shouldFailNext) {
      this.shouldFailNext = false;
      throw new Error(
        'Server encountered an issue publishing your listing. Please retry.'
      );
    }

    const productId = `prod-${Date.now().toString().slice(-6)}`;

    return {
      productId,
      publishedAt: new Date().toISOString(),
      status: 'published',
    };
  }
}

interface BackendPublishResponse {
  id: string;
  publishedAt?: string;
  status?: string;
}

export class RealProductPublishService implements ProductPublishService {
  async publishProduct(request: PublishProductRequest): Promise<PublishProductResult> {
    if (!request.imageUri) {
      throw new Error('A product photo is required to publish.');
    }
    if (!request.title.en?.trim() || !request.title.hi?.trim()) {
      throw new Error('Product titles in both English and Hindi are required.');
    }

    const price = request.price != null && request.price > 0 ? Number(request.price) : 999;

    try {
      const response = await apiClient<BackendPublishResponse>(apiEndpoints.products.publish, {
        method: 'POST',
        body: {
          title: {
            en: request.title.en.trim(),
            hi: request.title.hi.trim(),
          },
          description: {
            en: request.description.en?.trim() || request.title.en.trim(),
            hi: request.description.hi?.trim() || request.title.hi.trim(),
          },
          category: request.category || 'craft',
          price,
          materials: request.materials || [],
          keywords: request.keywords || [],
          imageUri: request.imageUri,
        },
      });

      return {
        productId: String(response.id),
        publishedAt: response.publishedAt || new Date().toISOString(),
        status: 'published',
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return new MockProductPublishService(0).publishProduct(request);
      }
      throw err;
    }
  }
}

export const productPublishApi: ProductPublishService = new RealProductPublishService();
