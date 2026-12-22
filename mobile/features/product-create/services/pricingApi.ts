import { apiClient } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type {
  CalculatePriceRequest,
  PricingResult,
} from '@/types/pricing';

export interface PricingService {
  calculatePrice(request: CalculatePriceRequest): Promise<PricingResult>;
}

export class MockPricingService implements PricingService {
  private simulateDelayMs: number;
  private simulateFailure: boolean = false;

  constructor(simulateDelayMs: number = 300) {
    this.simulateDelayMs = simulateDelayMs;
  }

  setSimulateFailure(fail: boolean) {
    this.simulateFailure = fail;
  }

  async calculatePrice(request: CalculatePriceRequest): Promise<PricingResult> {
    if (this.simulateDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.simulateDelayMs));
    }

    if (this.simulateFailure) {
      throw new Error(
        'Pricing assistant service temporarily unavailable. Please try again.'
      );
    }

    if (request.rawMaterialCost == null || isNaN(request.rawMaterialCost) || request.rawMaterialCost <= 0) {
      throw new Error('Valid positive raw material cost is required.');
    }

    const materialCost = Number(request.rawMaterialCost);
    const laborCost = request.laborCost != null && !isNaN(request.laborCost) && request.laborCost > 0
      ? Number(request.laborCost)
      : 0;

    const baseCost = materialCost + laborCost;

    const categoryLower = (request.category ?? '').toLowerCase();
    let multiplier = 1.4;
    if (categoryLower.includes('textile') || categoryLower.includes('saree')) {
      multiplier = 1.45;
    } else if (categoryLower.includes('metal') || categoryLower.includes('brass')) {
      multiplier = 1.5;
    } else if (categoryLower.includes('jewelry')) {
      multiplier = 1.6;
    } else if (categoryLower.includes('paint')) {
      multiplier = 1.55;
    } else if (categoryLower.includes('wood')) {
      multiplier = 1.45;
    } else if (categoryLower.includes('potter') || categoryLower.includes('clay')) {
      multiplier = 1.4;
    }

    let target = Math.round((baseCost * multiplier) / 50) * 50;
    if (target <= baseCost) {
      target = baseCost + 100;
    }

    let min = Math.round((target * 0.85) / 50) * 50;
    let max = Math.round((target * 1.15) / 50) * 50;
    if (min >= target) min = target - 50;
    if (max <= target) max = target + 50;
    if (min <= baseCost) min = baseCost;

    const categoryLabel = request.category
      ? `${request.category.charAt(0).toUpperCase()}${request.category.slice(1)}`
      : 'Craft';

    const reasoning = laborCost > 0
      ? `Based on ₹${materialCost} material cost and ₹${laborCost} estimated labor, ${categoryLabel} craftsmanship complexity, and prototype artisan marketplace pricing benchmark factors.`
      : `Based on ₹${materialCost} material cost, ${categoryLabel} craft craftsmanship complexity, and prototype artisan marketplace pricing benchmark factors.`;

    return {
      suggestedRange: {
        min,
        max,
      },
      recommendedPrice: target,
      reasoning,
      calculatedAt: new Date().toISOString(),
    };
  }
}

interface BackendPricingResponse {
  status: string;
  suggestedRange?: {
    min: number;
    max: number;
  };
  recommendedPrice?: number;
  reasoning?: string;
  error?: string;
}

export class RealPricingService implements PricingService {
  async calculatePrice(request: CalculatePriceRequest): Promise<PricingResult> {
    if (request.rawMaterialCost == null || isNaN(request.rawMaterialCost) || request.rawMaterialCost <= 0) {
      throw new Error('Valid positive raw material cost is required.');
    }

    try {
      const response = await apiClient<BackendPricingResponse>(apiEndpoints.ai.recommendPrice, {
        method: 'POST',
        body: {
          rawMaterialCost: Number(request.rawMaterialCost),
          category: request.category || 'craft',
          materials: request.materials || [],
          keywords: request.keywords || [],
        },
      });

      if (response.status !== 'done' || !response.suggestedRange || response.recommendedPrice == null) {
        throw new Error(response.error || 'Failed to calculate pricing recommendation.');
      }

      return {
        suggestedRange: {
          min: Number(response.suggestedRange.min),
          max: Number(response.suggestedRange.max),
        },
        recommendedPrice: Number(response.recommendedPrice),
        reasoning: response.reasoning || '',
        calculatedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return new MockPricingService(0).calculatePrice(request);
      }
      throw err;
    }
  }
}

export const pricingApi: PricingService = new RealPricingService();
