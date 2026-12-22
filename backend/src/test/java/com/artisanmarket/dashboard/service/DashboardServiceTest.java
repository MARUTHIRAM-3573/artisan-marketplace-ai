package com.artisanmarket.dashboard.service;

import com.artisanmarket.dashboard.dto.DashboardSummaryResponse;
import com.artisanmarket.orders.model.Order;
import com.artisanmarket.orders.model.OrderItem;
import com.artisanmarket.orders.model.OrderStatus;
import com.artisanmarket.orders.repository.OrderItemRepository;
import com.artisanmarket.orders.repository.OrderRepository;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderItemRepository orderItemRepository;

    @InjectMocks
    private DashboardService dashboardService;

    private UUID artisanId;
    private User artisan;

    @BeforeEach
    void setUp() {
        artisanId = UUID.randomUUID();
        artisan = new User();
        artisan.setId(artisanId);
        artisan.setName("Kamla Devi");
    }

    @Test
    @DisplayName("Calculates correct metrics and aggregates products and orders for authenticated artisan")
    void testGetArtisanDashboardSummary_Success() {
        // Products
        Product p1 = new Product();
        p1.setId(UUID.randomUUID());
        p1.setArtisan(artisan);
        p1.setStatus(ProductStatus.PUBLISHED);
        p1.setFinalPrice(new BigDecimal("3499.00"));

        Product p2 = new Product();
        p2.setId(UUID.randomUUID());
        p2.setArtisan(artisan);
        p2.setStatus(ProductStatus.UNPUBLISHED);
        p2.setFinalPrice(new BigDecimal("1200.00"));

        when(productRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId))
                .thenReturn(List.of(p1, p2));

        // Orders
        Order o1 = new Order();
        o1.setId(UUID.randomUUID());
        o1.setStatus(OrderStatus.PLACED);
        o1.setItems(new ArrayList<>());

        Order o2 = new Order();
        o2.setId(UUID.randomUUID());
        o2.setStatus(OrderStatus.DELIVERED);
        o2.setItems(new ArrayList<>());

        when(orderRepository.findByArtisanId(eq(artisanId), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of(o1, o2)));

        // Order items for revenue
        OrderItem it1 = new OrderItem();
        it1.setId(UUID.randomUUID());
        it1.setArtisanId(artisanId);
        it1.setUnitPriceSnapshot(new BigDecimal("3499.00"));
        it1.setQuantity(2);
        it1.setOrder(o1);

        OrderItem it2 = new OrderItem();
        it2.setId(UUID.randomUUID());
        it2.setArtisanId(artisanId);
        it2.setUnitPriceSnapshot(new BigDecimal("1200.00"));
        it2.setQuantity(1);
        it2.setOrder(o2);

        when(orderItemRepository.findByArtisanId(artisanId))
                .thenReturn(List.of(it1, it2));

        DashboardSummaryResponse response = dashboardService.getArtisanDashboardSummary(artisanId);

        assertNotNull(response);
        assertEquals(2, response.metrics().totalProducts());
        assertEquals(1, response.metrics().inStockProducts());
        assertEquals(2, response.metrics().totalOrders());
        assertEquals(1, response.metrics().pendingOrders());
        assertEquals(1, response.metrics().fulfilledOrders());
        // 3499*2 + 1200*1 = 6998 + 1200 = 8198
        assertEquals(new BigDecimal("8198.00"), response.metrics().totalRevenue());

        assertEquals(2, response.products().size());
        assertEquals(2, response.recentOrders().size());
    }

    @Test
    @DisplayName("Returns zero metrics when artisan has no products or orders")
    void testGetArtisanDashboardSummary_Empty() {
        when(productRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId))
                .thenReturn(List.of());
        when(orderRepository.findByArtisanId(eq(artisanId), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of()));
        when(orderItemRepository.findByArtisanId(artisanId))
                .thenReturn(List.of());

        DashboardSummaryResponse response = dashboardService.getArtisanDashboardSummary(artisanId);

        assertNotNull(response);
        assertEquals(0, response.metrics().totalProducts());
        assertEquals(0, response.metrics().inStockProducts());
        assertEquals(0, response.metrics().totalOrders());
        assertEquals(0, response.metrics().pendingOrders());
        assertEquals(0, response.metrics().fulfilledOrders());
        assertEquals(BigDecimal.ZERO, response.metrics().totalRevenue());
        assertTrue(response.products().isEmpty());
        assertTrue(response.recentOrders().isEmpty());
    }
}
