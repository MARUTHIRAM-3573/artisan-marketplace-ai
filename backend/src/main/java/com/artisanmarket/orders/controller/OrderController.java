package com.artisanmarket.orders.controller;

import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.common.security.UserPrincipal;
import com.artisanmarket.orders.dto.CreateOrderRequest;
import com.artisanmarket.orders.dto.OrderResponse;
import com.artisanmarket.orders.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping({"/api/orders", "/orders"})
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<OrderResponse>> checkout(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        OrderResponse response = orderService.createOrder(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.of(response));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getMyOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        List<OrderResponse> orders = orderService.getBuyerOrders(principal.getId(), page, size);
        return ResponseEntity.ok(ApiResponse.of(orders));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<OrderResponse>> getBuyerOrderDetail(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        OrderResponse order = orderService.getBuyerOrderDetail(id, principal.getId());
        return ResponseEntity.ok(ApiResponse.of(order));
    }

    @GetMapping("/artisan")
    @PreAuthorize("hasRole('ARTISAN')")
    public ResponseEntity<ApiResponse<List<OrderResponse>>> getArtisanOrders(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        List<OrderResponse> orders = orderService.getArtisanOrders(principal.getId(), page, size);
        return ResponseEntity.ok(ApiResponse.of(orders));
    }

    @GetMapping("/artisan/{id}")
    @PreAuthorize("hasRole('ARTISAN')")
    public ResponseEntity<ApiResponse<OrderResponse>> getArtisanOrderDetail(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        OrderResponse order = orderService.getArtisanOrderDetail(id, principal.getId());
        return ResponseEntity.ok(ApiResponse.of(order));
    }
}
