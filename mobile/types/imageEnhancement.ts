import type { CatalogDraft } from './catalog';
import type { PricingDraft } from './pricing';
import type { PublishProductResult } from './publish';

export type EnhancementStatus =
  | 'idle'
  | 'preview'
  | 'processing'
  | 'enhanced'
  | 'accepted'
  | 'failed';

export interface ImageEnhancementRequest {
  imageUri: string;
  fileName?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType?: string;
}

export interface ImageEnhancementResult {
  originalImageUri: string;
  enhancedImageUri: string;
  width: number;
  height: number;
  enhancementsApplied: string[];
  processedAt: string;
}

export interface ImageDraft {
  originalUri: string;
  enhancedUri?: string;
  fileName?: string;
  fileSize?: number;
  width?: number;
  height?: number;
  status: EnhancementStatus;
  enhancementsApplied?: string[];
  error?: string;
}

export type ProductCreationStep =
  | 'image'
  | 'voice'
  | 'pricing'
  | 'review'
  | 'published';

export interface ProductDraft {
  step: ProductCreationStep;
  image?: ImageDraft;
  catalog?: CatalogDraft;
  pricing?: PricingDraft;
  published?: PublishProductResult;
}
