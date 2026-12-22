export type PricingCalculationStatus =
  | 'idle'
  | 'calculating'
  | 'calculated'
  | 'accepted'
  | 'failed';

export interface CalculatePriceRequest {
  rawMaterialCost: number;
  laborCost?: number;
  category?: string;
  materials?: string[];
  keywords?: string[];
  itemTitle?: string;
}

export interface PricingResult {
  suggestedRange: {
    min: number;
    max: number;
  };
  recommendedPrice: number;
  reasoning: string;
  calculatedAt: string;
}

export interface PricingDraft {
  rawMaterialCost?: number;
  laborCost?: number;
  suggestedRange?: {
    min: number;
    max: number;
  };
  recommendedPrice?: number;
  finalPrice?: number;
  reasoning?: string;
  calculatedAt?: string;
  status?: PricingCalculationStatus;
  error?: string;
}
