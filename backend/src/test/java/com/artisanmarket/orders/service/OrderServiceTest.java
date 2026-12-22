package com.artisanmarket.orders.service;

import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.orders.dto.AddressDto;
import com.artisanmarket.orders.dto.CreateOrderRequest;
import com.artisanmarket.orders.dto.OrderItemRequest;
import com.artisanmarket.orders.dto.OrderItemResponse;
import com.artisanmarket.orders.dto.OrderResponse;
import com.artisanmarket.orders.model.Address;
import com.artisanmarket.orders.model.Order;
import com.artisanmarket.orders.model.OrderItem;
import com.artisanmarket.orders.model.OrderStatus;
import com.artisanmarket.orders.model.PaymentStatus;
import com.artisanmarket.orders.repository.OrderRepository;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private OrderService orderService;

    private User buyer;
    private User artisan1;
    private User artisan2;
    private Product product1;
    private Product product2;
    private AddressDto sampleAddress;

    @BeforeEach
    void setUp() {
        buyer = new User("Aarav Buyer", "buyer@test.com", "hash", Role.BUYER, "en");
        buyer.setId(UUID.randomUUID());

        artisan1 = new User("Kamla Devi", "kamla@test.com", "hash", Role.ARTISAN, "en");
        artisan1.setId(UUID.randomUUID());

        artisan2 = new User("Rameshwar Prajapati", "ramesh@test.com", "hash", Role.ARTISAN, "en");
        artisan2.setId(UUID.randomUUID());

        product1 = new Product(artisan1, null, new BigDecimal("3499.00"));
        product1.setId(UUID.randomUUID());
        product1.setCatalogI18nList(List.of(
                new ProductCatalogI18n(product1, "en", "Handwoven Chanderi Silk Saree", "Fine silk saree"),
                new ProductCatalogI18n(product1, "hi", "हथकरघा चंदेरी सिल्क साड़ी", "बढ़िया सिल्क साड़ी")
        ));

        product2 = new Product(artisan2, null, new BigDecimal("899.00"));
        product2.setId(UUID.randomUUID());
        product2.setCatalogI18nList(List.of(
                new ProductCatalogI18n(product2, "en", "Blue Glazed Terracotta Vase", "Handmade blue vase"),
                new ProductCatalogI18n(product2, "hi", "नीला ग्लेज्ड टेराकोटा फूलदान", "हाथ से बना फूलदान")
        ));

        sampleAddress = new AddressDto(
                "Aarav Buyer",
                "+91 98765 43210",
                "Flat 402, Lotus Greens, Sector 45",
                null,
                "Noida",
                "Uttar Pradesh",
                "201301"
        );
    }

    @Test
    @DisplayName("createOrder successfully creates order and snapshots product prices and titles")
    void testCreateOrder_Success() {
        CreateOrderRequest request = new CreateOrderRequest(
                List.of(
                        new OrderItemRequest(product1.getId(), 1),
                        new OrderItemRequest(product2.getId(), 2)
                ),
                sampleAddress,
                "SIMULATED_CARD"
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(productRepository.findById(product1.getId())).thenReturn(Optional.of(product1));
        when(productRepository.findById(product2.getId())).thenReturn(Optional.of(product2));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.createOrder(buyer.getId(), request);

        assertNotNull(response);
        assertEquals(buyer.getId(), response.userId());
        assertEquals(2, response.items().size());

        // Total: 3499 * 1 + 899 * 2 = 3499 + 1798 = 5297
        assertEquals(new BigDecimal("5297.00"), response.totalAmount());
        assertEquals("placed", response.status());
        assertEquals("SIMULATED_PAID", response.paymentStatus());

        OrderItemResponse item1 = response.items().stream()
                .filter(i -> i.productId().equals(product1.getId()))
                .findFirst().orElseThrow();
        assertEquals("Handwoven Chanderi Silk Saree", item1.productTitle().en());
        assertEquals("Kamla Devi", item1.artisanName());
        assertEquals(artisan1.getId(), item1.artisanId());
        assertEquals(new BigDecimal("3499.00"), item1.price());

        verify(orderRepository, times(1)).save(any(Order.class));
    }

    @Test
    @DisplayName("createOrder with COD sets payment status to PENDING")
    void testCreateOrder_COD_SetsPendingPayment() {
        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "COD"
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(productRepository.findById(product1.getId())).thenReturn(Optional.of(product1));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.createOrder(buyer.getId(), request);

        assertEquals("COD", response.paymentMethod());
        assertEquals("PENDING", response.paymentStatus());
    }

    @Test
    @DisplayName("createOrder rejects unpublished products with 400 Bad Request")
    void testCreateOrder_UnpublishedProduct_ThrowsBadRequest() {
        product1.setStatus(ProductStatus.UNPUBLISHED);

        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(productRepository.findById(product1.getId())).thenReturn(Optional.of(product1));

        ApiException ex = assertThrows(ApiException.class, () -> orderService.createOrder(buyer.getId(), request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("not available for purchase"));
    }

    @Test
    @DisplayName("createOrder rejects nonexistent product with 404 Not Found")
    void testCreateOrder_NonexistentProduct_ThrowsNotFound() {
        UUID nonexistentId = UUID.randomUUID();
        CreateOrderRequest request = new CreateOrderRequest(
                List.of(new OrderItemRequest(nonexistentId, 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));
        when(productRepository.findById(nonexistentId)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> orderService.createOrder(buyer.getId(), request));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
    }

    @Test
    @DisplayName("createOrder rejects empty items list with 400 Bad Request")
    void testCreateOrder_EmptyItems_ThrowsBadRequest() {
        CreateOrderRequest request = new CreateOrderRequest(
                List.of(),
                sampleAddress,
                "SIMULATED_CARD"
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));

        ApiException ex = assertThrows(ApiException.class, () -> orderService.createOrder(buyer.getId(), request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    @DisplayName("getBuyerOrderDetail returns order when owned by buyer")
    void testGetBuyerOrderDetail_Success() {
        Order order = new Order(buyer, OrderStatus.PLACED, new BigDecimal("3499.00"), "SIMULATED_CARD",
                PaymentStatus.SIMULATED_PAID, sampleAddress.toEntity());
        UUID orderId = order.getId();

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));

        OrderResponse response = orderService.getBuyerOrderDetail(orderId, buyer.getId());
        assertNotNull(response);
        assertEquals(orderId, response.id());
    }

    @Test
    @DisplayName("getBuyerOrderDetail throws 403 Forbidden when requested by another buyer")
    void testGetBuyerOrderDetail_OtherBuyer_ThrowsForbidden() {
        Order order = new Order(buyer, OrderStatus.PLACED, new BigDecimal("3499.00"), "SIMULATED_CARD",
                PaymentStatus.SIMULATED_PAID, sampleAddress.toEntity());
        UUID orderId = order.getId();

        UUID otherBuyerId = UUID.randomUUID();
        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));

        ApiException ex = assertThrows(ApiException.class, () -> orderService.getBuyerOrderDetail(orderId, otherBuyerId));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    @DisplayName("getArtisanOrderDetail scopes order items to only items belonging to that artisan")
    void testGetArtisanOrderDetail_ScopedToArtisan() {
        Order order = new Order(buyer, OrderStatus.PLACED, new BigDecimal("5297.00"), "SIMULATED_CARD",
                PaymentStatus.SIMULATED_PAID, sampleAddress.toEntity());

        OrderItem item1 = new OrderItem(order, product1, artisan1.getId(), "Saree", "साड़ी",
                new BigDecimal("3499.00"), 1, "textiles", "Kamla Devi", null);
        OrderItem item2 = new OrderItem(order, product2, artisan2.getId(), "Vase", "फूलदान",
                new BigDecimal("899.00"), 2, "pottery", "Rameshwar Prajapati", null);

        order.addItem(item1);
        order.addItem(item2);

        when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));

        // When Artisan 1 requests details, they must only see their item and their total (3499.00)
        OrderResponse artisan1View = orderService.getArtisanOrderDetail(order.getId(), artisan1.getId());
        assertEquals(1, artisan1View.items().size());
        assertEquals(artisan1.getId(), artisan1View.items().get(0).artisanId());
        assertEquals(new BigDecimal("3499.00"), artisan1View.total());

        // When Artisan 2 requests details, they must only see their item and their total (1798.00)
        OrderResponse artisan2View = orderService.getArtisanOrderDetail(order.getId(), artisan2.getId());
        assertEquals(1, artisan2View.items().size());
        assertEquals(artisan2.getId(), artisan2View.items().get(0).artisanId());
        assertEquals(new BigDecimal("1798.00"), artisan2View.total());
    }

    @Test
    @DisplayName("getArtisanOrderDetail throws 403 Forbidden if artisan has no items in the order")
    void testGetArtisanOrderDetail_NoItems_ThrowsForbidden() {
        Order order = new Order(buyer, OrderStatus.PLACED, new BigDecimal("3499.00"), "SIMULATED_CARD",
                PaymentStatus.SIMULATED_PAID, sampleAddress.toEntity());

        OrderItem item1 = new OrderItem(order, product1, artisan1.getId(), "Saree", "साड़ी",
                new BigDecimal("3499.00"), 1, "textiles", "Kamla Devi", null);
        order.addItem(item1);

        when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));

        UUID unrelatedArtisanId = UUID.randomUUID();
        ApiException ex = assertThrows(ApiException.class, () -> orderService.getArtisanOrderDetail(order.getId(), unrelatedArtisanId));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }
}
