package com.artisanmarket.products.dto;

import com.artisanmarket.products.model.ProductStatus;
import jakarta.validation.constraints.NotNull;

public record ProductStatusUpdateRequest(
        @NotNull(message = "Status is required")
        ProductStatus status
) {
}
