package com.artisanmarket.categories.controller;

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

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CategoryControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    private String getAuthToken() throws Exception {
        RegisterRequest req = new RegisterRequest("Test User", "testcat@example.com", "pass12345", Role.BUYER);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.path("data").path("token").asText();
    }

    @Test
    @DisplayName("GET /api/categories rejects unauthenticated requests with 401")
    void testGetCategoriesWithoutAuth() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code", is("unauthorized")))
                .andExpect(jsonPath("$.status", is(401)));
    }

    @Test
    @DisplayName("GET /api/categories returns 5 seeded categories with bilingual content")
    void testGetCategoriesWithAuth() throws Exception {
        String token = getAuthToken();

        mockMvc.perform(get("/api/categories")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(5)))
                .andExpect(jsonPath("$.data[0].slug", is("textiles")))
                .andExpect(jsonPath("$.data[0].name.en", is("Textiles")))
                .andExpect(jsonPath("$.data[0].name.hi", is("वस्त्र व हथकरघा")))
                .andExpect(jsonPath("$.data[0].icon", is("🧵")))
                .andExpect(jsonPath("$.data[1].slug", is("pottery")))
                .andExpect(jsonPath("$.data[1].name.en", is("Pottery")))
                .andExpect(jsonPath("$.data[1].name.hi", is("मिट्टी के बर्तन")))
                .andExpect(jsonPath("$.data[1].icon", is("🏺")));
    }
}
