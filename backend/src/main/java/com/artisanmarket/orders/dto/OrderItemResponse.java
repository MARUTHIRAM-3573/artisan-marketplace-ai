package com.artisanmarket.orders.dto;

import com.artisanmarket.common.response.LocalizedText;
import com.artisanmarket.orders.model.OrderItem;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderItemResponse(
        UUID id,
        UUID productId,
        LocalizedText productTitle,
        BigDecimal price,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal subtotal,
        String category,
        String artisanName,
        UUID artisanId,
        String imageUrl
) {
    public static OrderItemResponse fromEntity(OrderItem item) {
        BigDecimal price = item.getUnitPriceSnapshot();
        BigDecimal subtotal = price.multiply(BigDecimal.valueOf(item.getQuantity()));
        return new OrderItemResponse(
                item.getId(),
                item.getProduct() != null ? item.getProduct().getId() : null,
                LocalizedText.of(item.getTitleEn(), item.getTitleHi()),
                price,
                price,
                item.getQuantity(),
                subtotal,
                item.getCategory(),
                item.getArtisanName(),
                item.getArtisanId(),
                item.getImageUrl()
        );
    }
}
