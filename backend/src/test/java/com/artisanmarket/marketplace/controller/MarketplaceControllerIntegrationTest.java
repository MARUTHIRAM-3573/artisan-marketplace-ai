package com.artisanmarket.marketplace.controller;

import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.categories.model.Category;
import com.artisanmarket.categories.repository.CategoryRepository;
import com.artisanmarket.products.model.*;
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
import java.time.Instant;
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
class MarketplaceControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private String buyerToken;
    private String artisanToken;
    private Product publishedPottery;
    private Product publishedTextile;
    private Product unpublishedWoodwork;

    @BeforeEach
    void setUp() throws Exception {
        productRepository.deleteAll();
        userRepository.deleteAll();

        buyerToken = registerAndGetToken("Buyer Anita", "anita@buyer.in", Role.BUYER);
        artisanToken = registerAndGetToken("Artisan Dev", "dev@artisan.in", Role.ARTISAN);

        User artisan = userRepository.findByEmailIgnoreCase("dev@artisan.in").orElseThrow();
        Category potteryCat = categoryRepository.findById("pottery").orElseThrow();
        Category textilesCat = categoryRepository.findById("textiles").orElseThrow();
        Category woodworkCat = categoryRepository.findById("woodwork").orElseThrow();

        // 1. Published Pottery Product
        publishedPottery = new Product(artisan, potteryCat, new BigDecimal("650.00"));
        publishedPottery.setStatus(ProductStatus.PUBLISHED);
        publishedPottery.setPublishedAt(Instant.now().minusSeconds(3600));
        publishedPottery.setMaterials(List.of("Terracotta Clay", "Natural Glaze"));
        publishedPottery.setKeywords(List.of("pottery", "vase", "terracotta"));
        publishedPottery.addCatalogI18n(new ProductCatalogI18n(publishedPottery, "en", "Terracotta Floral Vase", "Handmade rustic floral terracotta vase"));
        publishedPottery.addCatalogI18n(new ProductCatalogI18n(publishedPottery, "hi", "टेराकोटा फूलदान", "हस्तनिर्मित पारंपरिक मिट्टी का फूलदान"));
        publishedPottery.addImage(new ProductImage(publishedPottery, ImageType.ENHANCED, "/media/products/vase.jpg", 0));
        publishedPottery = productRepository.save(publishedPottery);

        // 2. Published Textile Product
        publishedTextile = new Product(artisan, textilesCat, new BigDecimal("2200.00"));
        publishedTextile.setStatus(ProductStatus.PUBLISHED);
        publishedTextile.setPublishedAt(Instant.now().minusSeconds(1800));
        publishedTextile.setMaterials(List.of("Chanderi Silk", "Zari"));
        publishedTextile.setKeywords(List.of("saree", "silk", "chanderi", "handloom"));
        publishedTextile.addCatalogI18n(new ProductCatalogI18n(publishedTextile, "en", "Chanderi Handloom Saree", "Pure handwoven Chanderi silk saree"));
        publishedTextile.addCatalogI18n(new ProductCatalogI18n(publishedTextile, "hi", "चंदेरी हथकरघा साड़ी", "शुद्ध हाथ से बुनी चंदेरी रेशमी साड़ी"));
        publishedTextile.addImage(new ProductImage(publishedTextile, ImageType.ENHANCED, "/media/products/saree.jpg", 0));
        publishedTextile = productRepository.save(publishedTextile);

        // 3. Unpublished Woodwork Product
        unpublishedWoodwork = new Product(artisan, woodworkCat, new BigDecimal("1500.00"));
        unpublishedWoodwork.setStatus(ProductStatus.UNPUBLISHED);
        unpublishedWoodwork.setPublishedAt(Instant.now().minusSeconds(7200));
        unpublishedWoodwork.setMaterials(List.of("Teak Wood"));
        unpublishedWoodwork.setKeywords(List.of("wood", "carving"));
        unpublishedWoodwork.addCatalogI18n(new ProductCatalogI18n(unpublishedWoodwork, "en", "Teak Wood Spice Box", "Hand carved teak wood spice box"));
        unpublishedWoodwork.addCatalogI18n(new ProductCatalogI18n(unpublishedWoodwork, "hi", "सागौन की लकड़ी का मसाला डिब्बा", "नक्काशीदार मसाला डिब्बा"));
        unpublishedWoodwork = productRepository.save(unpublishedWoodwork);
    }

    @AfterEach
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

    @Test
    @DisplayName("GET /api/marketplace/products returns published products for buyer and excludes unpublished products")
    void testListProducts_BuyerSuccess_OnlyPublished() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[*].title.en", hasItems("Chanderi Handloom Saree", "Terracotta Floral Vase")))
                .andExpect(jsonPath("$.data[*].title.en", not(hasItem("Teak Wood Spice Box"))));
    }

    @Test
    @DisplayName("GET /api/marketplace/products also accessible by authenticated artisan")
    void testListProducts_ArtisanAccess() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));
    }

    @Test
    @DisplayName("GET /api/marketplace/products rejects unauthenticated requests with 401 Unauthorized")
    void testListProducts_UnauthenticatedRejected() throws Exception {
        mockMvc.perform(get("/api/marketplace/products"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/marketplace/products?categoryId=pottery filters products by category")
    void testListProducts_FilterByCategory() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .param("categoryId", "pottery")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Terracotta Floral Vase")))
                .andExpect(jsonPath("$.data[0].category", is("pottery")));
    }

    @Test
    @DisplayName("GET /api/marketplace/products?q=chanderi searches case-insensitively across English text")
    void testListProducts_SearchEnglish() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .param("q", "chanderi")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Chanderi Handloom Saree")));
    }

    @Test
    @DisplayName("GET /api/marketplace/products?q=फूलदान searches across Hindi text")
    void testListProducts_SearchHindi() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .param("q", "फूलदान")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Terracotta Floral Vase")));
    }

    @Test
    @DisplayName("GET /api/marketplace/products supports pagination")
    void testListProducts_Pagination() throws Exception {
        mockMvc.perform(get("/api/marketplace/products")
                        .param("page", "0")
                        .param("size", "1")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                // Most recent published first
                .andExpect(jsonPath("$.data[0].title.en", is("Chanderi Handloom Saree")));

        mockMvc.perform(get("/api/marketplace/products")
                        .param("page", "1")
                        .param("size", "1")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].title.en", is("Terracotta Floral Vase")));
    }

    @Test
    @DisplayName("GET /api/marketplace/products/{id} returns full product details for published product")
    void testGetProductDetail_PublishedSuccess() throws Exception {
        mockMvc.perform(get("/api/marketplace/products/" + publishedPottery.getId())
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id", is(publishedPottery.getId().toString())))
                .andExpect(jsonPath("$.data.title.en", is("Terracotta Floral Vase")))
                .andExpect(jsonPath("$.data.title.hi", is("टेराकोटा फूलदान")))
                .andExpect(jsonPath("$.data.description.en", is("Handmade rustic floral terracotta vase")))
                .andExpect(jsonPath("$.data.price", is(650.00)))
                .andExpect(jsonPath("$.data.finalPrice", is(650.00)))
                .andExpect(jsonPath("$.data.category", is("pottery")))
                .andExpect(jsonPath("$.data.artisanName", is("Artisan Dev")))
                .andExpect(jsonPath("$.data.imageUrl", is("/media/products/vase.jpg")))
                .andExpect(jsonPath("$.data.materials", hasItems("Terracotta Clay", "Natural Glaze")))
                .andExpect(jsonPath("$.data.keywords", hasItems("pottery", "vase", "terracotta")))
                .andExpect(jsonPath("$.data.inStock", is(true)));
    }

    @Test
    @DisplayName("GET /api/marketplace/products/{id} for unpublished product returns 404 Not Found")
    void testGetProductDetail_UnpublishedReturns404() throws Exception {
        mockMvc.perform(get("/api/marketplace/products/" + unpublishedWoodwork.getId())
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code", is("not_found")));
    }

    @Test
    @DisplayName("GET /api/marketplace/products/{id} for nonexistent product returns 404 Not Found")
    void testGetProductDetail_NonexistentReturns404() throws Exception {
        UUID randomId = UUID.randomUUID();
        mockMvc.perform(get("/api/marketplace/products/" + randomId)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code", is("not_found")));
    }

    @Test
    @DisplayName("GET /api/marketplace/categories returns 200 OK with all seeded categories")
    void testGetMarketplaceCategories() throws Exception {
        mockMvc.perform(get("/api/marketplace/categories")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(5)))
                .andExpect(jsonPath("$.data[*].id", hasItems("textiles", "pottery", "woodwork", "metalcraft", "jewelry")));
    }
}
