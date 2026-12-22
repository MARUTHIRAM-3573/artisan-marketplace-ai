package com.artisanmarket.ai.controller;

import com.artisanmarket.ai.dto.ImageEnhancementResult;
import com.artisanmarket.ai.dto.PricingRecommendationRequest;
import com.artisanmarket.ai.dto.PricingRecommendationResult;
import com.artisanmarket.ai.dto.VoiceCatalogResult;
import com.artisanmarket.ai.service.ImageEnhancementService;
import com.artisanmarket.ai.service.PricingService;
import com.artisanmarket.ai.service.VoiceCatalogService;
import com.artisanmarket.common.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping({"/api/ai", "/ai"})
@PreAuthorize("hasRole('ARTISAN')")
public class AiController {

    private final ImageEnhancementService imageEnhancementService;
    private final VoiceCatalogService voiceCatalogService;
    private final PricingService pricingService;

    public AiController(
            ImageEnhancementService imageEnhancementService,
            VoiceCatalogService voiceCatalogService,
            PricingService pricingService
    ) {
        this.imageEnhancementService = imageEnhancementService;
        this.voiceCatalogService = voiceCatalogService;
        this.pricingService = pricingService;
    }

    @PostMapping(value = "/enhance-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ImageEnhancementResult>> enhanceImage(
            @RequestParam("file") MultipartFile file
    ) {
        ImageEnhancementResult result = imageEnhancementService.enhanceImage(file);
        return ResponseEntity.ok(ApiResponse.of(result));
    }

    @PostMapping(value = "/voice-catalog", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<VoiceCatalogResult>> voiceCatalog(
            @RequestParam("file") MultipartFile file
    ) {
        VoiceCatalogResult result = voiceCatalogService.transcribeAndGenerateCatalog(file);
        return ResponseEntity.ok(ApiResponse.of(result));
    }

    @PostMapping(value = "/recommend-price", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<PricingRecommendationResult>> recommendPrice(
            @Valid @RequestBody PricingRecommendationRequest request
    ) {
        PricingRecommendationResult result = pricingService.recommendPrice(request);
        return ResponseEntity.ok(ApiResponse.of(result));
    }
}
