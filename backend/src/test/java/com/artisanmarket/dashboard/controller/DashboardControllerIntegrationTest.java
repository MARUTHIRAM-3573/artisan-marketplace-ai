package com.artisanmarket.dashboard.controller;

import com.artisanmarket.auth.dto.RegisterRequest;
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

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DashboardControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    private String artisanToken;
    private String buyerToken;

    @BeforeEach
    void setUp() throws Exception {
        long ts = System.currentTimeMillis();

        // Register artisan
        RegisterRequest artisanReq = new RegisterRequest(
                "Dash Artisan " + ts,
                "dash_artisan_" + ts + "@market.in",
                "password123",
                Role.ARTISAN
        );
        MvcResult artisanRes = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(artisanReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode artisanNode = objectMapper.readTree(artisanRes.getResponse().getContentAsString());
        artisanToken = artisanNode.path("data").path("token").asText();

        // Register buyer
        RegisterRequest buyerReq = new RegisterRequest(
                "Dash Buyer " + ts,
                "dash_buyer_" + ts + "@market.in",
                "password123",
                Role.BUYER
        );
        MvcResult buyerRes = mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(buyerReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode buyerNode = objectMapper.readTree(buyerRes.getResponse().getContentAsString());
        buyerToken = buyerNode.path("data").path("token").asText();
    }

    @Test
    @DisplayName("ARTISAN can retrieve dashboard summary")
    void testGetDashboardSummary_Artisan_Success() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.metrics").exists())
                .andExpect(jsonPath("$.data.metrics.totalProducts", notNullValue()))
                .andExpect(jsonPath("$.data.metrics.inStockProducts", notNullValue()))
                .andExpect(jsonPath("$.data.metrics.totalOrders", notNullValue()))
                .andExpect(jsonPath("$.data.metrics.pendingOrders", notNullValue()))
                .andExpect(jsonPath("$.data.metrics.fulfilledOrders", notNullValue()))
                .andExpect(jsonPath("$.data.metrics.totalRevenue", notNullValue()))
                .andExpect(jsonPath("$.data.recentOrders", notNullValue()))
                .andExpect(jsonPath("$.data.products", notNullValue()));
    }

    @Test
    @DisplayName("Alias /dashboard/summary works for ARTISAN")
    void testGetDashboardSummary_Alias_Success() throws Exception {
        mockMvc.perform(get("/dashboard/summary")
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.metrics").exists());
    }

    @Test
    @DisplayName("BUYER receives 403 Forbidden when accessing dashboard")
    void testGetDashboardSummary_Buyer_Forbidden() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Unauthenticated request receives 401 Unauthorized")
    void testGetDashboardSummary_Unauthenticated_Unauthorized() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
    }
}
