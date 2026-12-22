package com.artisanmarket.products.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public record ProductDraftRequest(
        @NotNull(message = "Title is required")
        @Valid
        BilingualTextDto title,

        @NotNull(message = "Description is required")
        @Valid
        BilingualTextDto description,

        @NotBlank(message = "Category is required")
        String category,

        @NotNull(message = "Price is required")
        @Positive(message = "Price must be positive")
        BigDecimal price,

        List<String> materials,
        List<String> keywords,
        String imageUri,
        List<ProductImageDto> images,
        PricingInfoDto pricing
) {
}
