package com.artisanmarket.orders.controller;

import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.categories.model.Category;
import com.artisanmarket.categories.repository.CategoryRepository;
import com.artisanmarket.orders.dto.AddressDto;
import com.artisanmarket.orders.dto.CreateOrderRequest;
import com.artisanmarket.orders.dto.OrderItemRequest;
import com.artisanmarket.orders.repository.OrderItemRepository;
import com.artisanmarket.orders.repository.OrderRepository;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OrderControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private String buyer1Token;
    private String buyer2Token;
    private String artisan1Token;
    private String artisan2Token;
    private User artisan1User;
    private User artisan2User;
    private Product product1;
    private Product product2;
    private Product unpublishedProduct;
    private AddressDto sampleAddress;

    @BeforeEach
    void setUp() throws Exception {
        orderItemRepository.deleteAll();
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();

        buyer1Token = registerAndGetToken("Aarav Buyer", "aarav@buyer.com", Role.BUYER);
        buyer2Token = registerAndGetToken("Priya Buyer", "priya@buyer.com", Role.BUYER);
        artisan1Token = registerAndGetToken("Kamla Devi", "kamla@artisan.com", Role.ARTISAN);
        artisan2Token = registerAndGetToken("Rameshwar Prajapati", "ramesh@artisan.com", Role.ARTISAN);

        artisan1User = userRepository.findByEmailIgnoreCase("kamla@artisan.com").orElseThrow();
        artisan2User = userRepository.findByEmailIgnoreCase("ramesh@artisan.com").orElseThrow();

        Category textiles = categoryRepository.findBySlug("textiles").orElse(null);
        Category pottery = categoryRepository.findBySlug("pottery").orElse(null);

        product1 = new Product(artisan1User, textiles, new BigDecimal("3499.00"));
        product1.setCatalogI18nList(List.of(
                new ProductCatalogI18n(product1, "en", "Handwoven Chanderi Silk Saree", "Fine handwoven silk saree"),
                new ProductCatalogI18n(product1, "hi", "हथकरघा चंदेरी सिल्क साड़ी", "बढ़िया सिल्क साड़ी")
        ));
        product1 = productRepository.save(product1);

        product2 = new Product(artisan2User, pottery, new BigDecimal("899.00"));
        product2.setCatalogI18nList(List.of(
                new ProductCatalogI18n(product2, "en", "Blue Glazed Terracotta Vase", "Handmade pottery vase"),
                new ProductCatalogI18n(product2, "hi", "नीला ग्लेज्ड टेराकोटा फूलदान", "हाथ से बना फूलदान")
        ));
        product2 = productRepository.save(product2);

        unpublishedProduct = new Product(artisan1User, textiles, new BigDecimal("1200.00"));
        unpublishedProduct.setStatus(ProductStatus.UNPUBLISHED);
        unpublishedProduct.setCatalogI18nList(List.of(
                new ProductCatalogI18n(unpublishedProduct, "en", "Unpublished Shawl", "Draft")
        ));
        unpublishedProduct = productRepository.save(unpublishedProduct);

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

    @AfterEach
    void tearDown() {
        orderItemRepository.deleteAll();
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String registerAndGetToken(String name, String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, "password123", role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.path("data").path("token").asText();
    }

    @Test
    @DisplayName("POST /api/orders successfully creates order with 201 Created and snapshots prices")
    void testCheckout_Success() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(
                        new OrderItemRequest(product1.getId(), 1),
                        new OrderItemRequest(product2.getId(), 2)
                ),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").isNotEmpty())
                .andExpect(jsonPath("$.data.status", is("placed")))
                .andExpect(jsonPath("$.data.paymentMethod", is("SIMULATED_CARD")))
                .andExpect(jsonPath("$.data.paymentStatus", is("SIMULATED_PAID")))
                .andExpect(jsonPath("$.data.total", is(5297.00)))
                .andExpect(jsonPath("$.data.items", hasSize(2)))
                .andExpect(jsonPath("$.data.items[0].productTitle.en", is("Handwoven Chanderi Silk Saree")))
                .andExpect(jsonPath("$.data.items[0].price", is(3499.00)))
                .andExpect(jsonPath("$.data.items[0].artisanName", is("Kamla Devi")))
                .andExpect(jsonPath("$.data.items[1].productTitle.en", is("Blue Glazed Terracotta Vase")))
                .andExpect(jsonPath("$.data.items[1].price", is(899.00)))
                .andExpect(jsonPath("$.data.items[1].quantity", is(2)))
                .andExpect(jsonPath("$.data.address.city", is("Noida")));
    }

    @Test
    @DisplayName("POST /api/orders rejected with 401 Unauthorized when unauthenticated")
    void testCheckout_Unauthenticated_ThrowsUnauthorized() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/orders rejected with 403 Forbidden when called by an artisan")
    void testCheckout_ArtisanRole_ThrowsForbidden() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("POST /api/orders rejected with 400 Bad Request when product is unpublished")
    void testCheckout_UnpublishedProduct_ThrowsBadRequest() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(unpublishedProduct.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("bad_request")));
    }

    @Test
    @DisplayName("POST /api/orders rejected with 404 Not Found when product does not exist")
    void testCheckout_NonexistentProduct_ThrowsNotFound() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(UUID.randomUUID(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("POST /api/orders rejected with 400 Bad Request on invalid quantity")
    void testCheckout_InvalidQuantity_ThrowsBadRequest() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 0)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("GET /api/orders/mine retrieves orders placed by the authenticated buyer")
    void testGetBuyerOrders_Success() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/orders/mine")
                        .header("Authorization", "Bearer " + buyer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].total", is(3499.00)));
    }

    @Test
    @DisplayName("GET /api/orders/{id} retrieves order detail for the owning buyer")
    void testGetBuyerOrderDetail_Success() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        MvcResult res = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();

        String orderId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        mockMvc.perform(get("/api/orders/" + orderId)
                        .header("Authorization", "Bearer " + buyer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id", is(orderId)))
                .andExpect(jsonPath("$.data.buyerName", is("Aarav Buyer")));
    }

    @Test
    @DisplayName("GET /api/orders/{id} returns 403 Forbidden when accessed by a different buyer")
    void testGetBuyerOrderDetail_OtherBuyer_Forbidden() throws Exception {
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(new OrderItemRequest(product1.getId(), 1)),
                sampleAddress,
                "SIMULATED_CARD"
        );

        MvcResult res = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();

        String orderId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        mockMvc.perform(get("/api/orders/" + orderId)
                        .header("Authorization", "Bearer " + buyer2Token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("GET /api/orders/{id} returns 404 Not Found for nonexistent order UUID")
    void testGetBuyerOrderDetail_Nonexistent_NotFound() throws Exception {
        mockMvc.perform(get("/api/orders/" + UUID.randomUUID())
                        .header("Authorization", "Bearer " + buyer1Token))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("GET /api/orders/artisan and /api/orders/artisan/{id} return only the items belonging to that artisan")
    void testGetArtisanOrders_ScopedToOwnItems() throws Exception {
        // Buyer 1 purchases item from Artisan 1 (3499.00) and item from Artisan 2 (899.00 * 2 = 1798.00)
        CreateOrderRequest req = new CreateOrderRequest(
                List.of(
                        new OrderItemRequest(product1.getId(), 1),
                        new OrderItemRequest(product2.getId(), 2)
                ),
                sampleAddress,
                "SIMULATED_CARD"
        );

        MvcResult res = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + buyer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();

        String orderId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Artisan 1 lists their orders
        mockMvc.perform(get("/api/orders/artisan")
                        .header("Authorization", "Bearer " + artisan1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].items", hasSize(1)))
                .andExpect(jsonPath("$.data[0].items[0].productTitle.en", is("Handwoven Chanderi Silk Saree")))
                .andExpect(jsonPath("$.data[0].total", is(3499.00)));

        // Artisan 1 gets order detail: only their item and their total
        mockMvc.perform(get("/api/orders/artisan/" + orderId)
                        .header("Authorization", "Bearer " + artisan1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].productTitle.en", is("Handwoven Chanderi Silk Saree")))
                .andExpect(jsonPath("$.data.total", is(3499.00)));

        // Artisan 2 gets order detail: only their item and their total
        mockMvc.perform(get("/api/orders/artisan/" + orderId)
                        .header("Authorization", "Bearer " + artisan2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].productTitle.en", is("Blue Glazed Terracotta Vase")))
                .andExpect(jsonPath("$.data.items[0].quantity", is(2)))
                .andExpect(jsonPath("$.data.total", is(1798.00)));
    }

    @Test
    @DisplayName("GET /api/orders/artisan returns 403 Forbidden when called by a buyer")
    void testGetArtisanOrders_BuyerRole_Forbidden() throws Exception {
        mockMvc.perform(get("/api/orders/artisan")
                        .header("Authorization", "Bearer " + buyer1Token))
                .andExpect(status().isForbidden());
    }
}
