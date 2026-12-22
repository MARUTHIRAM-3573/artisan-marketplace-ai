package com.artisanmarket.products.dto;

import com.artisanmarket.products.model.PricingInfo;

import java.math.BigDecimal;

public record PricingInfoDto(
        BigDecimal rawMaterialCost,
        BigDecimal suggestedMin,
        BigDecimal suggestedMax,
        BigDecimal recommendedPrice,
        String reasoning
) {
    public static PricingInfoDto fromEntity(PricingInfo pricingInfo) {
        if (pricingInfo == null) {
            return null;
        }
        return new PricingInfoDto(
                pricingInfo.getRawMaterialCost(),
                pricingInfo.getSuggestedMin(),
                pricingInfo.getSuggestedMax(),
                pricingInfo.getRecommendedPrice(),
                pricingInfo.getReasoning()
        );
    }
}
