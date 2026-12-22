import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import type { CatalogDraft, GenerateCatalogResult } from '@/types/catalog';
import type {
  ImageDraft,
  ImageEnhancementResult,
  ProductCreationStep,
  ProductDraft,
} from '@/types/imageEnhancement';
import type { PricingResult } from '@/types/pricing';
import type { PublishProductResult } from '@/types/publish';

interface ProductDraftContextValue {
  draft: ProductDraft;
  setStep(step: ProductCreationStep): void;

  // Image actions (Increment 8)
  selectImage(data: {
    uri: string;
    fileName?: string;
    fileSize?: number;
    width?: number;
    height?: number;
  }): void;
  startEnhancing(): void;
  setEnhanced(result: ImageEnhancementResult): void;
  setEnhancementError(errorMessage: string): void;
  acceptEnhancedImage(): void;
  resetImage(): void;

  // Catalog actions (Increment 9)
  setCatalogAudio(audioUri: string, durationMs?: number): void;
  startCatalogGeneration(): void;
  setGeneratedCatalog(result: GenerateCatalogResult): void;
  setCatalogError(errorMessage: string): void;
  updateCatalogFields(fields: Partial<CatalogDraft>): void;
  resetCatalog(): void;

  // Pricing actions (Increment 10)
  setPricingCosts(rawMaterialCost: number, laborCost?: number): void;
  startPricingCalculation(): void;
  setPricingResult(
    result: PricingResult,
    rawMaterialCost: number,
    laborCost?: number
  ): void;
  setPricingError(errorMessage: string): void;
  acceptRecommendedPrice(): void;
  setCustomFinalPrice(price: number): void;
  resetPricing(): void;

  // Publish actions (Increment 11)
  setPublished(result: PublishProductResult): void;
  clearDraft(): void;
}

const ProductDraftContext = createContext<ProductDraftContextValue | undefined>(
  undefined
);

export function ProductDraftProvider({
  children,
  initialDraft,
}: PropsWithChildren<{ initialDraft?: ProductDraft }>) {
  const [draft, setDraft] = useState<ProductDraft>(
    initialDraft ?? {
      step: 'image',
    }
  );

  const setStep = useCallback((step: ProductCreationStep) => {
    setDraft((prev) => ({ ...prev, step }));
  }, []);

  // Image actions
  const selectImage = useCallback(
    (data: {
      uri: string;
      fileName?: string;
      fileSize?: number;
      width?: number;
      height?: number;
    }) => {
      setDraft((prev) => ({
        ...prev,
        image: {
          originalUri: data.uri,
          fileName: data.fileName,
          fileSize: data.fileSize,
          width: data.width,
          height: data.height,
          status: 'preview',
        },
      }));
    },
    []
  );

  const startEnhancing = useCallback(() => {
    setDraft((prev) => {
      if (!prev.image) return prev;
      return {
        ...prev,
        image: {
          ...prev.image,
          status: 'processing',
          error: undefined,
        },
      };
    });
  }, []);

  const setEnhanced = useCallback((result: ImageEnhancementResult) => {
    setDraft((prev) => {
      if (!prev.image) return prev;
      return {
        ...prev,
        image: {
          ...prev.image,
          enhancedUri: result.enhancedImageUri,
          enhancementsApplied: result.enhancementsApplied,
          width: result.width,
          height: result.height,
          status: 'enhanced',
          error: undefined,
        },
      };
    });
  }, []);

  const setEnhancementError = useCallback((errorMessage: string) => {
    setDraft((prev) => {
      if (!prev.image) return prev;
      return {
        ...prev,
        image: {
          ...prev.image,
          status: 'failed',
          error: errorMessage,
        },
      };
    });
  }, []);

  const acceptEnhancedImage = useCallback(() => {
    setDraft((prev) => {
      if (!prev.image) return prev;
      return {
        ...prev,
        image: {
          ...prev.image,
          status: 'accepted',
        },
      };
    });
  }, []);

  const resetImage = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      image: undefined,
    }));
  }, []);

  // Catalog actions
  const setCatalogAudio = useCallback(
    (audioUri: string, durationMs?: number) => {
      setDraft((prev) => ({
        ...prev,
        catalog: {
          audioUri,
          audioDurationMs: durationMs,
          status: 'recorded',
          title: prev.catalog?.title ?? { en: '', hi: '' },
          description: prev.catalog?.description ?? { en: '', hi: '' },
          category: prev.catalog?.category ?? 'textiles',
          materials: prev.catalog?.materials ?? [],
          keywords: prev.catalog?.keywords ?? [],
        },
      }));
    },
    []
  );

  const startCatalogGeneration = useCallback(() => {
    setDraft((prev) => {
      if (!prev.catalog) return prev;
      return {
        ...prev,
        catalog: {
          ...prev.catalog,
          status: 'generating',
          error: undefined,
        },
      };
    });
  }, []);

  const setGeneratedCatalog = useCallback((result: GenerateCatalogResult) => {
    setDraft((prev) => ({
      ...prev,
      catalog: {
        audioUri: prev.catalog?.audioUri,
        audioDurationMs: prev.catalog?.audioDurationMs,
        status: 'generated',
        recognizedText: result.recognizedText,
        title: result.title,
        description: result.description,
        category: result.category,
        materials: result.materials,
        keywords: result.keywords,
        error: undefined,
      },
    }));
  }, []);

  const setCatalogError = useCallback((errorMessage: string) => {
    setDraft((prev) => {
      if (!prev.catalog) return prev;
      return {
        ...prev,
        catalog: {
          ...prev.catalog,
          status: 'failed',
          error: errorMessage,
        },
      };
    });
  }, []);

  const updateCatalogFields = useCallback(
    (fields: Partial<CatalogDraft>) => {
      setDraft((prev) => {
        if (!prev.catalog) return prev;
        return {
          ...prev,
          catalog: {
            ...prev.catalog,
            ...fields,
          },
        };
      });
    },
    []
  );

  const resetCatalog = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      catalog: undefined,
    }));
  }, []);

  // Pricing actions (Increment 10)
  const setPricingCosts = useCallback(
    (rawMaterialCost: number, laborCost?: number) => {
      setDraft((prev) => ({
        ...prev,
        pricing: {
          ...prev.pricing,
          rawMaterialCost,
          laborCost,
          status: prev.pricing?.status ?? 'idle',
        },
      }));
    },
    []
  );

  const startPricingCalculation = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        status: 'calculating',
        error: undefined,
      },
    }));
  }, []);

  const setPricingResult = useCallback(
    (
      result: PricingResult,
      rawMaterialCost: number,
      laborCost?: number
    ) => {
      setDraft((prev) => ({
        ...prev,
        pricing: {
          rawMaterialCost,
          laborCost,
          suggestedRange: result.suggestedRange,
          recommendedPrice: result.recommendedPrice,
          finalPrice: result.recommendedPrice,
          reasoning: result.reasoning,
          status: 'calculated',
          error: undefined,
        },
      }));
    },
    []
  );

  const setPricingError = useCallback((errorMessage: string) => {
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        status: 'failed',
        error: errorMessage,
      },
    }));
  }, []);

  const acceptRecommendedPrice = useCallback(() => {
    setDraft((prev) => {
      if (!prev.pricing?.recommendedPrice) return prev;
      return {
        ...prev,
        pricing: {
          ...prev.pricing,
          finalPrice: prev.pricing.recommendedPrice,
          status: 'accepted',
        },
      };
    });
  }, []);

  const setCustomFinalPrice = useCallback((price: number) => {
    setDraft((prev) => {
      if (!prev.pricing) return prev;
      return {
        ...prev,
        pricing: {
          ...prev.pricing,
          finalPrice: price,
          status: 'accepted',
        },
      };
    });
  }, []);

  const resetPricing = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      pricing: undefined,
    }));
  }, []);

  // Publish actions
  const setPublished = useCallback((result: PublishProductResult) => {
    setDraft((prev) => ({
      ...prev,
      step: 'published',
      published: result,
    }));
  }, []);

  const clearDraft = useCallback(() => {
    setDraft({
      step: 'image',
    });
  }, []);

  const value = useMemo<ProductDraftContextValue>(
    () => ({
      draft,
      setStep,
      selectImage,
      startEnhancing,
      setEnhanced,
      setEnhancementError,
      acceptEnhancedImage,
      resetImage,
      setCatalogAudio,
      startCatalogGeneration,
      setGeneratedCatalog,
      setCatalogError,
      updateCatalogFields,
      resetCatalog,
      setPricingCosts,
      startPricingCalculation,
      setPricingResult,
      setPricingError,
      acceptRecommendedPrice,
      setCustomFinalPrice,
      resetPricing,
      setPublished,
      clearDraft,
    }),
    [
      draft,
      setStep,
      selectImage,
      startEnhancing,
      setEnhanced,
      setEnhancementError,
      acceptEnhancedImage,
      resetImage,
      setCatalogAudio,
      startCatalogGeneration,
      setGeneratedCatalog,
      setCatalogError,
      updateCatalogFields,
      resetCatalog,
      setPricingCosts,
      startPricingCalculation,
      setPricingResult,
      setPricingError,
      acceptRecommendedPrice,
      setCustomFinalPrice,
      resetPricing,
      setPublished,
      clearDraft,
    ]
  );

  return (
    <ProductDraftContext.Provider value={value}>
      {children}
    </ProductDraftContext.Provider>
  );
}

export function useProductDraft(): ProductDraftContextValue {
  const context = useContext(ProductDraftContext);
  if (!context) {
    throw new Error(
      'useProductDraft must be used within a ProductDraftProvider.'
    );
  }
  return context;
}
