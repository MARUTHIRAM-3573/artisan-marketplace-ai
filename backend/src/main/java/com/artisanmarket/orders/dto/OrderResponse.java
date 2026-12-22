package com.artisanmarket.orders.dto;

import com.artisanmarket.orders.model.Order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrderResponse(
        UUID id,
        UUID userId,
        UUID buyerId,
        String buyerName,
        String buyerContact,
        String deliveryAddress,
        AddressDto address,
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal total,
        BigDecimal totalAmount,
        String status,
        String paymentMethod,
        String paymentStatus,
        Instant createdAt
) {
    public static OrderResponse fromEntity(Order order, UUID artisanScopeId) {
        List<OrderItemResponse> allItems = order.getItems().stream()
                .filter(item -> artisanScopeId == null || item.getArtisanId().equals(artisanScopeId))
                .map(OrderItemResponse::fromEntity)
                .toList();

        BigDecimal computedTotal = allItems.stream()
                .map(OrderItemResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // If not scoped, use order's total amount; if scoped, use sum of artisan's items
        BigDecimal effectiveTotal = artisanScopeId == null ? order.getTotalAmount() : computedTotal;

        String formattedAddress = order.getDeliveryAddress() != null
                ? order.getDeliveryAddress().toFormattedString()
                : "";

        String buyerName = order.getDeliveryAddress() != null ? order.getDeliveryAddress().getFullName() : "";
        String buyerContact = order.getDeliveryAddress() != null ? order.getDeliveryAddress().getPhone() : "";

        return new OrderResponse(
                order.getId(),
                order.getBuyer() != null ? order.getBuyer().getId() : null,
                order.getBuyer() != null ? order.getBuyer().getId() : null,
                buyerName,
                buyerContact,
                formattedAddress,
                AddressDto.fromEntity(order.getDeliveryAddress()),
                allItems,
                effectiveTotal,
                effectiveTotal,
                effectiveTotal,
                order.getStatus() != null ? order.getStatus().toValue() : "placed",
                order.getPaymentMethod(),
                order.getPaymentStatus() != null ? order.getPaymentStatus().name() : "SIMULATED_PAID",
                order.getCreatedAt()
        );
    }
}
