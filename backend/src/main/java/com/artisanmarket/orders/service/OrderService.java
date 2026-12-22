package com.artisanmarket.orders.service;

import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.orders.dto.CreateOrderRequest;
import com.artisanmarket.orders.dto.OrderItemRequest;
import com.artisanmarket.orders.dto.OrderResponse;
import com.artisanmarket.orders.model.*;
import com.artisanmarket.orders.repository.OrderRepository;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductImage;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public OrderService(OrderRepository orderRepository,
                        ProductRepository productRepository,
                        UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public OrderResponse createOrder(UUID buyerId, CreateOrderRequest request) {
        if (buyerId == null) {
            throw new ApiException("Authentication required to place an order", "unauthorized", HttpStatus.UNAUTHORIZED);
        }

        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ApiException("Buyer not found", "not_found", HttpStatus.NOT_FOUND));

        if (request.items() == null || request.items().isEmpty()) {
            throw new ApiException("Order must contain at least one item", "bad_request", HttpStatus.BAD_REQUEST);
        }

        Address deliveryAddress = request.resolveAddress(buyer.getName(), null);
        if (deliveryAddress.getFullName() == null || deliveryAddress.getFullName().isBlank() ||
                deliveryAddress.getLine1() == null || deliveryAddress.getLine1().isBlank() ||
                deliveryAddress.getCity() == null || deliveryAddress.getCity().isBlank() ||
                deliveryAddress.getState() == null || deliveryAddress.getState().isBlank() ||
                deliveryAddress.getPostalCode() == null || deliveryAddress.getPostalCode().isBlank()) {
            throw new ApiException("Complete shipping address (name, street, city, state, postal code) is required", "bad_request", HttpStatus.BAD_REQUEST);
        }

        String paymentMethod = (request.paymentMethod() != null && !request.paymentMethod().isBlank())
                ? request.paymentMethod().trim()
                : "SIMULATED_CARD";

        PaymentStatus paymentStatus = "COD".equalsIgnoreCase(paymentMethod)
                ? PaymentStatus.PENDING
                : PaymentStatus.SIMULATED_PAID;

        BigDecimal totalAmount = BigDecimal.ZERO;
        Order order = new Order(buyer, OrderStatus.PLACED, BigDecimal.ZERO, paymentMethod, paymentStatus, deliveryAddress);

        for (OrderItemRequest itemReq : request.items()) {
            if (itemReq.productId() == null) {
                throw new ApiException("Product ID is required for each order item", "bad_request", HttpStatus.BAD_REQUEST);
            }
            if (itemReq.quantity() == null || itemReq.quantity() <= 0) {
                throw new ApiException("Item quantity must be greater than zero", "bad_request", HttpStatus.BAD_REQUEST);
            }

            Product product = productRepository.findById(itemReq.productId())
                    .orElseThrow(() -> new ApiException("Product not found: " + itemReq.productId(), "not_found", HttpStatus.NOT_FOUND));

            if (product.getStatus() != ProductStatus.PUBLISHED) {
                throw new ApiException("Product is not available for purchase: " + itemReq.productId(), "bad_request", HttpStatus.BAD_REQUEST);
            }

            // Server-side price snapshot: never trust client-submitted prices
            BigDecimal unitPrice = product.getFinalPrice();
            if (unitPrice == null || unitPrice.compareTo(BigDecimal.ZERO) <= 0) {
                throw new ApiException("Product has invalid pricing: " + itemReq.productId(), "bad_request", HttpStatus.BAD_REQUEST);
            }

            // Snapshot localized titles
            String titleEn = "";
            String titleHi = "";
            if (product.getCatalogI18nList() != null) {
                for (ProductCatalogI18n i18n : product.getCatalogI18nList()) {
                    if ("en".equalsIgnoreCase(i18n.getLanguage())) {
                        titleEn = i18n.getTitle();
                    } else if ("hi".equalsIgnoreCase(i18n.getLanguage())) {
                        titleHi = i18n.getTitle();
                    }
                }
            }
            if (titleEn.isBlank() && !titleHi.isBlank()) {
                titleEn = titleHi;
            }

            // Snapshot primary image URL
            String imageUrl = null;
            if (product.getImages() != null && !product.getImages().isEmpty()) {
                imageUrl = product.getImages().stream()
                        .sorted(Comparator.comparingInt(ProductImage::getDisplayOrder))
                        .map(ProductImage::getUrl)
                        .findFirst()
                        .orElse(null);
            }

            // Snapshot category and artisan info
            String category = product.getCategory() != null ? product.getCategory().getSlug() : "";
            UUID artisanId = product.getArtisan().getId();
            String artisanName = product.getArtisan().getName();

            OrderItem orderItem = new OrderItem(
                    order,
                    product,
                    artisanId,
                    titleEn,
                    titleHi,
                    unitPrice,
                    itemReq.quantity(),
                    category,
                    artisanName,
                    imageUrl
            );

            order.addItem(orderItem);
            BigDecimal itemTotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity()));
            totalAmount = totalAmount.add(itemTotal);
        }

        order.setTotalAmount(totalAmount);
        Order savedOrder = orderRepository.save(order);
        return OrderResponse.fromEntity(savedOrder, null);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getBuyerOrders(UUID buyerId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(Math.max(0, page), Math.max(1, size));
        return orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId, pageRequest)
                .map(order -> OrderResponse.fromEntity(order, null))
                .getContent();
    }

    @Transactional(readOnly = true)
    public OrderResponse getBuyerOrderDetail(UUID orderId, UUID buyerId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException("Order not found", "not_found", HttpStatus.NOT_FOUND));

        if (!order.getBuyer().getId().equals(buyerId)) {
            throw new ApiException("You do not have permission to access this order", "forbidden", HttpStatus.FORBIDDEN);
        }

        return OrderResponse.fromEntity(order, null);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getArtisanOrders(UUID artisanId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(Math.max(0, page), Math.max(1, size));
        return orderRepository.findByArtisanId(artisanId, pageRequest)
                .map(order -> OrderResponse.fromEntity(order, artisanId))
                .getContent();
    }

    @Transactional(readOnly = true)
    public OrderResponse getArtisanOrderDetail(UUID orderId, UUID artisanId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException("Order not found", "not_found", HttpStatus.NOT_FOUND));

        boolean hasArtisanItem = order.getItems().stream()
                .anyMatch(i -> i.getArtisanId().equals(artisanId));

        if (!hasArtisanItem) {
            throw new ApiException("You do not have permission to access this order", "forbidden", HttpStatus.FORBIDDEN);
        }

        return OrderResponse.fromEntity(order, artisanId);
    }
}
