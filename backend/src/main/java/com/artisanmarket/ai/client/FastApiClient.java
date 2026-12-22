package com.artisanmarket.ai.client;

import com.artisanmarket.ai.dto.CatalogFieldsDto;
import com.artisanmarket.ai.dto.ImageEnhancementResult;
import com.artisanmarket.ai.dto.PricingRecommendationRequest;
import com.artisanmarket.ai.dto.PricingRecommendationResult;
import com.artisanmarket.ai.dto.VoiceCatalogResult;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class FastApiClient {

    private static final Logger log = LoggerFactory.getLogger(FastApiClient.class);

    private final RestClient imageClient;
    private final RestClient voiceClient;
    private final RestClient pricingClient;
    private final RestClient healthClient;

    public FastApiClient(
            @Qualifier("fastApiImageClient") RestClient imageClient,
            @Qualifier("fastApiVoiceClient") RestClient voiceClient,
            @Qualifier("fastApiPricingClient") RestClient pricingClient,
            @Qualifier("fastApiHealthClient") RestClient healthClient
    ) {
        this.imageClient = imageClient;
        this.voiceClient = voiceClient;
        this.pricingClient = pricingClient;
        this.healthClient = healthClient;
    }

    public boolean isHealthy() {
        try {
            JsonNode response = healthClient.get()
                    .uri("/health")
                    .retrieve()
                    .body(JsonNode.class);
            return response != null && "ok".equalsIgnoreCase(response.path("status").asText());
        } catch (Exception e) {
            log.warn("FastAPI health check failed: {}", e.getMessage());
            return false;
        }
    }

    public PricingRecommendationResult recommendPrice(PricingRecommendationRequest request) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("raw_material_cost", request.rawMaterialCost());
        payload.put("category", request.category());
        payload.put("materials", request.safeMaterials());
        payload.put("keywords", request.safeKeywords());

        try {
            JsonNode response = pricingClient.post()
                    .uri("/recommend-price")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                return PricingRecommendationResult.failed("Empty response from AI service");
            }

            String status = response.path("status").asText("failed");
            if (!"done".equalsIgnoreCase(status)) {
                String error = response.path("error").asText("Pricing calculation failed");
                return PricingRecommendationResult.failed(error);
            }

            BigDecimal min = new BigDecimal(response.path("suggested_min").asText("0"));
            BigDecimal max = new BigDecimal(response.path("suggested_max").asText("0"));
            BigDecimal recommended = new BigDecimal(response.path("recommended_price").asText("0"));
            String reasoning = response.path("reasoning").asText();

            return PricingRecommendationResult.done(min, max, recommended, reasoning);

        } catch (ResourceAccessException rae) {
            log.error("Pricing service timeout or connection refused: {}", rae.getMessage());
            if (rae.getCause() instanceof SocketTimeoutException) {
                return PricingRecommendationResult.failed("processing_timeout");
            }
            return PricingRecommendationResult.failed("ai_service_unavailable");
        } catch (RestClientResponseException rcre) {
            log.error("FastAPI pricing error response [{}]: {}", rcre.getStatusCode(), rcre.getResponseBodyAsString());
            return PricingRecommendationResult.failed("pricing_service_error: " + rcre.getStatusCode().value());
        } catch (Exception e) {
            log.error("Unexpected error calling FastAPI pricing", e);
            return PricingRecommendationResult.failed("unexpected_pricing_error");
        }
    }

    public ImageEnhancementResult enhanceImage(byte[] imageBytes, String filename) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        ByteArrayResource resource = new ByteArrayResource(imageBytes) {
            @Override
            public String getFilename() {
                return filename != null ? filename : "product.jpg";
            }
        };
        body.add("file", resource);

        try {
            JsonNode response = imageClient.post()
                    .uri("/enhance-image")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                return ImageEnhancementResult.failed("Empty response from AI service");
            }

            String status = response.path("status").asText("failed");
            if (!"done".equalsIgnoreCase(status)) {
                String error = response.path("error").asText("Image enhancement failed");
                return ImageEnhancementResult.failed(error);
            }

            String enhancedData = response.path("enhanced_image").asText();
            if (enhancedData == null || enhancedData.isBlank()) {
                return ImageEnhancementResult.failed("No enhanced image data received");
            }

            return ImageEnhancementResult.done(enhancedData);

        } catch (ResourceAccessException rae) {
            log.error("Image service timeout or connection refused: {}", rae.getMessage());
            if (rae.getCause() instanceof SocketTimeoutException) {
                return ImageEnhancementResult.failed("processing_timeout");
            }
            return ImageEnhancementResult.failed("ai_service_unavailable");
        } catch (RestClientResponseException rcre) {
            log.error("FastAPI image error response [{}]: {}", rcre.getStatusCode(), rcre.getResponseBodyAsString());
            return ImageEnhancementResult.failed("image_service_error: " + rcre.getStatusCode().value());
        } catch (Exception e) {
            log.error("Unexpected error calling FastAPI enhance-image", e);
            return ImageEnhancementResult.failed("unexpected_image_error");
        }
    }

    public VoiceCatalogResult transcribeCatalog(byte[] audioBytes, String filename) {
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        ByteArrayResource resource = new ByteArrayResource(audioBytes) {
            @Override
            public String getFilename() {
                return filename != null ? filename : "voice.wav";
            }
        };
        body.add("file", resource);

        try {
            JsonNode response = voiceClient.post()
                    .uri("/transcribe-catalog")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                return VoiceCatalogResult.failed("Empty response from AI service");
            }

            String status = response.path("status").asText("failed");
            if (!"done".equalsIgnoreCase(status)) {
                String error = response.path("error").asText("Voice transcription failed");
                return VoiceCatalogResult.failed(error);
            }

            String recognizedText = response.path("recognized_text").asText();
            JsonNode catalogNode = response.path("catalog");

            List<String> materials = new ArrayList<>();
            catalogNode.path("materials").forEach(m -> materials.add(m.asText()));

            List<String> keywords = new ArrayList<>();
            catalogNode.path("keywords").forEach(k -> keywords.add(k.asText()));

            CatalogFieldsDto catalogDto = new CatalogFieldsDto(
                    catalogNode.path("title_en").asText(),
                    catalogNode.path("title_hi").asText(),
                    catalogNode.path("description_en").asText(),
                    catalogNode.path("description_hi").asText(),
                    catalogNode.path("category").asText(),
                    materials,
                    keywords
            );

            return VoiceCatalogResult.done(recognizedText, catalogDto);

        } catch (ResourceAccessException rae) {
            log.error("Voice service timeout or connection refused: {}", rae.getMessage());
            if (rae.getCause() instanceof SocketTimeoutException) {
                return VoiceCatalogResult.failed("processing_timeout");
            }
            return VoiceCatalogResult.failed("ai_service_unavailable");
        } catch (RestClientResponseException rcre) {
            log.error("FastAPI voice error response [{}]: {}", rcre.getStatusCode(), rcre.getResponseBodyAsString());
            return VoiceCatalogResult.failed("voice_service_error: " + rcre.getStatusCode().value());
        } catch (Exception e) {
            log.error("Unexpected error calling FastAPI transcribe-catalog", e);
            return VoiceCatalogResult.failed("unexpected_voice_error");
        }
    }
}
