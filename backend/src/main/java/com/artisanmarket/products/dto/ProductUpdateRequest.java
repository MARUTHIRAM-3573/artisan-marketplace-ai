package com.artisanmarket.products.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public record ProductUpdateRequest(
        @Valid
        BilingualTextDto title,

        @Valid
        BilingualTextDto description,

        String category,

        @Positive(message = "Price must be positive")
        BigDecimal price,

        List<String> materials,
        List<String> keywords,
        String imageUri,
        List<ProductImageDto> images
) {
}
