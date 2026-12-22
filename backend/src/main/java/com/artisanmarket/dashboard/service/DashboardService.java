package com.artisanmarket.dashboard.service;

import com.artisanmarket.dashboard.dto.ArtisanDashboardMetrics;
import com.artisanmarket.dashboard.dto.DashboardSummaryResponse;
import com.artisanmarket.orders.dto.OrderResponse;
import com.artisanmarket.orders.model.Order;
import com.artisanmarket.orders.model.OrderItem;
import com.artisanmarket.orders.model.OrderStatus;
import com.artisanmarket.orders.repository.OrderItemRepository;
import com.artisanmarket.orders.repository.OrderRepository;
import com.artisanmarket.products.dto.ProductResponse;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class DashboardService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;

    public DashboardService(
            ProductRepository productRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getArtisanDashboardSummary(UUID artisanId) {
        // 1. Fetch products
        List<Product> products = productRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId);
        long totalProducts = products.size();
        long inStockProducts = products.stream()
                .filter(p -> p.getStatus() == ProductStatus.PUBLISHED)
                .count();

        List<ProductResponse> productResponses = products.stream()
                .map(ProductResponse::fromEntity)
                .toList();

        // 2. Fetch orders containing artisan's products
        Page<Order> orderPage = orderRepository.findByArtisanId(artisanId, PageRequest.of(0, 50));
        List<Order> orders = orderPage.getContent();

        long totalOrders = orders.size();
        long pendingOrders = orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PLACED || o.getStatus() == OrderStatus.CONFIRMED || o.getStatus() == OrderStatus.SHIPPED)
                .count();
        long fulfilledOrders = orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.DELIVERED)
                .count();

        // 3. Calculate total revenue for this artisan
        BigDecimal totalRevenue = BigDecimal.ZERO;
        List<OrderItem> artisanItems = orderItemRepository.findByArtisanId(artisanId);
        for (OrderItem item : artisanItems) {
            Order parent = item.getOrder();
            if (parent != null && parent.getStatus() != OrderStatus.CANCELLED) {
                BigDecimal itemTotal = item.getUnitPriceSnapshot().multiply(BigDecimal.valueOf(item.getQuantity()));
                totalRevenue = totalRevenue.add(itemTotal);
            }
        }

        // 4. Map recent orders (top 5) scoped to this artisan
        List<OrderResponse> recentOrders = orders.stream()
                .limit(5)
                .map(o -> OrderResponse.fromEntity(o, artisanId))
                .toList();

        ArtisanDashboardMetrics metrics = new ArtisanDashboardMetrics(
                totalProducts,
                inStockProducts,
                totalOrders,
                pendingOrders,
                fulfilledOrders,
                totalRevenue
        );

        return new DashboardSummaryResponse(metrics, recentOrders, productResponses);
    }
}
