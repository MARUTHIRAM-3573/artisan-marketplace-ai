package com.artisanmarket.ai.dto;

import java.math.BigDecimal;

public record PricingRecommendationResult(
        String status,
        PriceRangeDto suggestedRange,
        BigDecimal recommendedPrice,
        String reasoning,
        String error
) {
    public static PricingRecommendationResult done(BigDecimal min, BigDecimal max, BigDecimal recommendedPrice, String reasoning) {
        return new PricingRecommendationResult("done", new PriceRangeDto(min, max), recommendedPrice, reasoning, null);
    }

    public static PricingRecommendationResult failed(String error) {
        return new PricingRecommendationResult("failed", null, null, null, error);
    }
}
