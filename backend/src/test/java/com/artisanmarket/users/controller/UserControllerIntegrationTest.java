package com.artisanmarket.users.controller;

import com.artisanmarket.auth.dto.RegisterRequest;
import com.artisanmarket.users.dto.UpdateProfileRequest;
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

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.artisanmarket.products.repository.ProductRepository productRepository;

    @BeforeEach
    void setUp() {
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
    @DisplayName("GET /api/users/me returns authenticated user profile")
    void testGetUsersMe() throws Exception {
        String token = registerAndGetToken("Lakshmi Sharma", "lakshmi@crafts.in", Role.ARTISAN);

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("Lakshmi Sharma")))
                .andExpect(jsonPath("$.data.email", is("lakshmi@crafts.in")))
                .andExpect(jsonPath("$.data.role", is("artisan")));
    }

    @Test
    @DisplayName("PATCH /api/users/me updates name and preferred language")
    void testPatchUsersMe() throws Exception {
        String token = registerAndGetToken("Lakshmi Sharma", "lakshmi@crafts.in", Role.ARTISAN);

        UpdateProfileRequest updateReq = new UpdateProfileRequest("Lakshmi S. Handicrafts", "hi");

        mockMvc.perform(patch("/api/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("Lakshmi S. Handicrafts")))
                .andExpect(jsonPath("$.data.preferredLanguage", is("hi")));
    }
}
