package com.artisanmarket.ai.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public record PricingRecommendationRequest(
        @NotNull(message = "Raw material cost is required")
        @Positive(message = "Raw material cost must be greater than zero")
        BigDecimal rawMaterialCost,

        @NotEmpty(message = "Category is required")
        String category,

        List<String> materials,
        List<String> keywords
) {
    public List<String> safeMaterials() {
        return materials != null ? materials : List.of();
    }

    public List<String> safeKeywords() {
        return keywords != null ? keywords : List.of();
    }
}
