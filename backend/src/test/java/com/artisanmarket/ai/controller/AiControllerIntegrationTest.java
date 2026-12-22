package com.artisanmarket.ai.controller;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.CatalogFieldsDto;
import com.artisanmarket.ai.dto.ImageEnhancementResult;
import com.artisanmarket.ai.dto.PricingRecommendationRequest;
import com.artisanmarket.ai.dto.PricingRecommendationResult;
import com.artisanmarket.ai.dto.VoiceCatalogResult;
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
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AiControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private FastApiClient fastApiClient;

    private String artisanToken;
    private String buyerToken;

    @BeforeEach
    void setUp() throws Exception {
        userRepository.deleteAll();

        artisanToken = registerAndGetToken("Artisan Dev", "dev@artisan.in", Role.ARTISAN);
        buyerToken = registerAndGetToken("Buyer Aarav", "aarav@buyer.in", Role.BUYER);
    }

    private String registerAndGetToken(String name, String email, Role role) throws Exception {
        RegisterRequest request = new RegisterRequest(name, email, "Pass@1234", role);
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("token").asText();
    }

    @Test
    @DisplayName("Recommend price succeeds for authenticated ARTISAN")
    void recommendPrice_artisan_success() throws Exception {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(450.0),
                "pottery",
                List.of("Clay"),
                List.of("glazed")
        );

        when(fastApiClient.recommendPrice(any(PricingRecommendationRequest.class)))
                .thenReturn(PricingRecommendationResult.done(
                        BigDecimal.valueOf(750),
                        BigDecimal.valueOf(1100),
                        BigDecimal.valueOf(900),
                        "Rule-based estimate for pottery"
                ));

        mockMvc.perform(post("/api/ai/recommend-price")
                        .header("Authorization", "Bearer " + artisanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("done")))
                .andExpect(jsonPath("$.data.recommendedPrice", is(900)))
                .andExpect(jsonPath("$.data.suggestedRange.min", is(750)))
                .andExpect(jsonPath("$.data.suggestedRange.max", is(1100)))
                .andExpect(jsonPath("$.data.reasoning", containsString("pottery")));
    }

    @Test
    @DisplayName("Recommend price alias /ai/recommend-price succeeds for ARTISAN")
    void recommendPrice_alias_success() throws Exception {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(300.0),
                "textiles",
                List.of(),
                List.of()
        );

        when(fastApiClient.recommendPrice(any(PricingRecommendationRequest.class)))
                .thenReturn(PricingRecommendationResult.done(
                        BigDecimal.valueOf(600),
                        BigDecimal.valueOf(900),
                        BigDecimal.valueOf(750),
                        "Rule-based estimate for textiles"
                ));

        mockMvc.perform(post("/ai/recommend-price")
                        .header("Authorization", "Bearer " + artisanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("done")));
    }

    @Test
    @DisplayName("Recommend price returns 403 for BUYER")
    void recommendPrice_buyer_forbidden() throws Exception {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(450.0),
                "pottery",
                List.of(),
                List.of()
        );

        mockMvc.perform(post("/api/ai/recommend-price")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Recommend price returns 401 when unauthenticated")
    void recommendPrice_unauthenticated() throws Exception {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(450.0),
                "pottery",
                List.of(),
                List.of()
        );

        mockMvc.perform(post("/api/ai/recommend-price")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Enhance image succeeds for ARTISAN and returns staged media URL")
    void enhanceImage_artisan_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "cup.jpg", "image/jpeg", new byte[]{1, 2, 3, 4, 5}
        );

        when(fastApiClient.enhanceImage(any(byte[].class), anyString()))
                .thenReturn(ImageEnhancementResult.done("data:image/jpeg;base64,AQIDBAU="));

        mockMvc.perform(multipart("/api/ai/enhance-image")
                        .file(file)
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("done")))
                .andExpect(jsonPath("$.data.enhancedImageUrl", startsWith("/media/staging/")));
    }

    @Test
    @DisplayName("Enhance image returns 403 for BUYER")
    void enhanceImage_buyer_forbidden() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "cup.jpg", "image/jpeg", new byte[]{1, 2, 3}
        );

        mockMvc.perform(multipart("/api/ai/enhance-image")
                        .file(file)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Voice catalog succeeds for ARTISAN and returns structured bilingual catalog")
    void voiceCatalog_artisan_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "description.wav", "audio/wav", new byte[]{1, 2, 3, 4, 5, 6}
        );

        CatalogFieldsDto catalog = new CatalogFieldsDto(
                "Handcrafted Brass Elephant Figurine",
                "हस्तनिर्मित पीतल हाथी मूर्ति",
                "Traditional lost wax Dhokra bell metal",
                "पारंपरिक ढोकरा धातु शिल्प",
                "metalcraft",
                List.of("Bell Metal", "Brass"),
                List.of("dhokra", "handcrafted")
        );

        when(fastApiClient.transcribeCatalog(any(byte[].class), anyString()))
                .thenReturn(VoiceCatalogResult.done("Handcrafted brass elephant figurine", catalog));

        mockMvc.perform(multipart("/api/ai/voice-catalog")
                        .file(file)
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("done")))
                .andExpect(jsonPath("$.data.recognizedText", is("Handcrafted brass elephant figurine")))
                .andExpect(jsonPath("$.data.catalog.titleEn", is("Handcrafted Brass Elephant Figurine")))
                .andExpect(jsonPath("$.data.catalog.titleHi", is("हस्तनिर्मित पीतल हाथी मूर्ति")))
                .andExpect(jsonPath("$.data.catalog.category", is("metalcraft")));
    }

    @Test
    @DisplayName("Voice catalog returns 403 for BUYER")
    void voiceCatalog_buyer_forbidden() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "description.wav", "audio/wav", new byte[]{1, 2, 3}
        );

        mockMvc.perform(multipart("/api/ai/voice-catalog")
                        .file(file)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }
}
