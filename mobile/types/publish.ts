import type { BilingualText } from './catalog';

export interface PublishProductRequest {
  title: BilingualText;
  description: BilingualText;
  category: string;
  materials: string[];
  keywords: string[];
  imageUri: string;
  price?: number; // Optional until Increment 10 is implemented
}

export interface PublishProductResult {
  productId: string;
  publishedAt: string;
  status: 'published';
}
