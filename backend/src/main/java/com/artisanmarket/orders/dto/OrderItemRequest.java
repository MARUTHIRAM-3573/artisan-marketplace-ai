package com.artisanmarket.orders.dto;

import com.artisanmarket.common.response.LocalizedText;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemRequest(
        @NotNull(message = "Product ID is required")
        UUID productId,

        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be positive")
        Integer quantity,

        // Optional client compatibility fields — server re-validates and snapshots from DB!
        BigDecimal price,
        LocalizedText productTitle,
        String category,
        String artisanName
) {
    public OrderItemRequest(UUID productId, Integer quantity) {
        this(productId, quantity, null, null, null, null);
    }
}
