package com.artisanmarket.products.controller;

import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.products.dto.*;
import com.artisanmarket.products.model.ImageType;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ArtisanProductControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    private String artisan1Token;
    private String artisan2Token;
    private String buyerToken;

    @BeforeEach
    void setUp() throws Exception {
        productRepository.deleteAll();
        userRepository.deleteAll();

        artisan1Token = registerAndGetToken("Artisan Ramesh", "ramesh@artisan.in", Role.ARTISAN);
        artisan2Token = registerAndGetToken("Artisan Suresh", "suresh@artisan.in", Role.ARTISAN);
        buyerToken = registerAndGetToken("Buyer Priya", "priya@buyer.in", Role.BUYER);
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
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

    private ProductDraftRequest createSampleDraftRequest() {
        return new ProductDraftRequest(
                BilingualTextDto.of("Terracotta Tea Cup Set", "टेराकोटा चाय कप सेट"),
                BilingualTextDto.of("Handcrafted clay cups set of 6", "मिट्टी के 6 हस्तनिर्मित कप"),
                "pottery",
                new BigDecimal("450.00"),
                List.of("Terracotta Clay", "Natural Glaze"),
                List.of("cup", "clay", "tea", "handmade"),
                "/media/products/sample-cup.jpg",
                List.of(new ProductImageDto(null, "/media/products/sample-cup.jpg", ImageType.ENHANCED, 0)),
                new PricingInfoDto(new BigDecimal("150.00"), new BigDecimal("350.00"), new BigDecimal("550.00"), new BigDecimal("450.00"), "Based on materials and firing cost")
        );
    }

    @Test
    @DisplayName("POST /api/products publishes product successfully with 201 Created and PUBLISHED status")
    void testPublishProduct_Success() throws Exception {
        ProductDraftRequest request = createSampleDraftRequest();

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").isNotEmpty())
                .andExpect(jsonPath("$.data.status", is("PUBLISHED")))
                .andExpect(jsonPath("$.data.title.en", is("Terracotta Tea Cup Set")))
                .andExpect(jsonPath("$.data.title.hi", is("टेराकोटा चाय कप सेट")))
                .andExpect(jsonPath("$.data.finalPrice", is(450.00)))
                .andExpect(jsonPath("$.data.materials", hasItems("Terracotta Clay", "Natural Glaze")))
                .andExpect(jsonPath("$.data.keywords", hasItems("cup", "clay", "tea", "handmade")))
                .andExpect(jsonPath("$.data.imageUrl", is("/media/products/sample-cup.jpg")))
                .andExpect(jsonPath("$.data.pricing.recommendedPrice", is(450.00)));
    }

    @Test
    @DisplayName("GET /api/products/mine returns only authenticated artisan's products")
    void testGetMyProducts() throws Exception {
        // Publish product for artisan 1
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isCreated());

        // Publish product for artisan 2
        ProductDraftRequest request2 = new ProductDraftRequest(
                BilingualTextDto.of("Wooden Box", "लकड़ी का डिब्बा"),
                BilingualTextDto.of("Hand carved sheesham box", "नक्काशीदार शीशम का डिब्बा"),
                "woodwork",
                new BigDecimal("800.00"),
                List.of("Sheesham Wood"),
                List.of("box", "wood"),
                null,
                null,
                null
        );
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request2)))
                .andExpect(status().isCreated());

        // Artisan 1 gets own products
        mockMvc.perform(get("/api/products/mine")
                        .header("Authorization", "Bearer " + artisan1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Terracotta Tea Cup Set")));

        // Artisan 2 gets own products
        mockMvc.perform(get("/api/products/mine")
                        .header("Authorization", "Bearer " + artisan2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Wooden Box")));
    }

    @Test
    @DisplayName("GET /api/products/{id} returns detail for owner, 403 for another artisan")
    void testGetProductDetail_OwnershipEnforced() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isCreated())
                .andReturn();

        String productId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Owner can access
        mockMvc.perform(get("/api/products/" + productId)
                        .header("Authorization", "Bearer " + artisan1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id", is(productId)))
                .andExpect(jsonPath("$.data.title.en", is("Terracotta Tea Cup Set")));

        // Another artisan cannot access -> 403
        mockMvc.perform(get("/api/products/" + productId)
                        .header("Authorization", "Bearer " + artisan2Token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code", is("forbidden")));
    }

    @Test
    @DisplayName("PATCH /api/products/{id} updates fields for owner, rejects non-owner with 403")
    void testUpdateProduct_OwnershipEnforced() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isCreated())
                .andReturn();

        String productId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        ProductUpdateRequest updateReq = new ProductUpdateRequest(
                BilingualTextDto.of("Updated Tea Cups", "अपडेटेड चाय कप"),
                null,
                null,
                new BigDecimal("500.00"),
                List.of("Terracotta Clay", "Premium Glaze"),
                null,
                null,
                null
        );

        // Another artisan cannot update -> 403
        mockMvc.perform(patch("/api/products/" + productId)
                        .header("Authorization", "Bearer " + artisan2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isForbidden());

        // Owner updates successfully -> 200
        mockMvc.perform(patch("/api/products/" + productId)
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title.en", is("Updated Tea Cups")))
                .andExpect(jsonPath("$.data.finalPrice", is(500.00)))
                .andExpect(jsonPath("$.data.materials", hasItem("Premium Glaze")));
    }

    @Test
    @DisplayName("PATCH /api/products/{id}/status toggles UNPUBLISHED and PUBLISHED, rejects non-owner with 403")
    void testToggleProductStatus_OwnershipEnforced() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isCreated())
                .andReturn();

        String productId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        ProductStatusUpdateRequest unpublishReq = new ProductStatusUpdateRequest(ProductStatus.UNPUBLISHED);

        // Non-owner rejected -> 403
        mockMvc.perform(patch("/api/products/" + productId + "/status")
                        .header("Authorization", "Bearer " + artisan2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unpublishReq)))
                .andExpect(status().isForbidden());

        // Owner unpublishes -> 200
        mockMvc.perform(patch("/api/products/" + productId + "/status")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(unpublishReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("UNPUBLISHED")));

        // Owner republishes -> 200
        ProductStatusUpdateRequest republishReq = new ProductStatusUpdateRequest(ProductStatus.PUBLISHED);
        mockMvc.perform(patch("/api/products/" + productId + "/status")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(republishReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PUBLISHED")));
    }

    @Test
    @DisplayName("BUYER role is forbidden from product publish and management endpoints")
    void testBuyerRoleForbidden() throws Exception {
        // Buyer attempts to publish product -> 403
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isForbidden());

        // Buyer attempts to access /api/products/mine -> 403
        mockMvc.perform(get("/api/products/mine")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Unauthenticated requests to product endpoints are rejected with 401 Unauthorized")
    void testUnauthenticatedRejected() throws Exception {
        mockMvc.perform(get("/api/products/mine"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createSampleDraftRequest())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Invalid request payload returns 400 Bad Request with standard validation error shape")
    void testInvalidRequestValidation() throws Exception {
        ProductDraftRequest invalidRequest = new ProductDraftRequest(
                null, // Missing title
                BilingualTextDto.of("", ""), // Blank description
                "", // Blank category
                new BigDecimal("-10.00"), // Negative price
                null,
                null,
                null,
                null,
                null
        );

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + artisan1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("request")))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    @DisplayName("Accessing nonexistent product returns 404 Not Found")
    void testNonexistentProductNotFound() throws Exception {
        UUID randomId = UUID.randomUUID();
        mockMvc.perform(get("/api/products/" + randomId)
                        .header("Authorization", "Bearer " + artisan1Token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code", is("not_found")));
    }
}
