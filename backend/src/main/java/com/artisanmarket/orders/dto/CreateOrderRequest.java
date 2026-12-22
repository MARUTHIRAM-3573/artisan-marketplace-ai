package com.artisanmarket.orders.dto;

import com.artisanmarket.orders.model.Address;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;

public record CreateOrderRequest(
        @NotEmpty(message = "Order must contain at least one item")
        List<@Valid OrderItemRequest> items,

        @Valid
        AddressDto address,

        String buyerName,
        String buyerContact,
        String deliveryAddress,
        String paymentMethod,

        // Optional frontend compatibility fields (server authenticates user and calculates totals)
        String userId,
        BigDecimal subtotal,
        BigDecimal total
) {
    public CreateOrderRequest(List<OrderItemRequest> items, AddressDto address, String paymentMethod) {
        this(items, address, null, null, null, paymentMethod, null, null, null);
    }

    public Address resolveAddress(String fallbackName, String fallbackPhone) {
        if (address != null) {
            return address.toEntity();
        }

        String name = (buyerName != null && !buyerName.isBlank()) ? buyerName : fallbackName;
        String phone = (buyerContact != null && !buyerContact.isBlank()) ? buyerContact : fallbackPhone;
        if (name == null || name.isBlank()) {
            name = "Valued Customer";
        }
        if (phone == null || phone.isBlank()) {
            phone = "+91 00000 00000";
        }

        if (deliveryAddress != null && !deliveryAddress.isBlank()) {
            // Parse flat address into line1 and remaining parts
            String[] parts = deliveryAddress.split(",");
            String line1 = parts[0].trim();
            String city = parts.length > 1 ? parts[1].trim() : "Local";
            String state = parts.length > 2 ? parts[2].trim() : "Local";
            String postalCode = "110001";
            if (parts.length > 3) {
                String last = parts[parts.length - 1].trim();
                String[] dashParts = last.split("-");
                if (dashParts.length > 1) {
                    postalCode = dashParts[dashParts.length - 1].trim();
                }
            }
            return new Address(name, phone, line1, null, city, state, postalCode);
        }

        return new Address(name, phone, "Standard Delivery Address", null, "New Delhi", "Delhi", "110001");
    }
}
