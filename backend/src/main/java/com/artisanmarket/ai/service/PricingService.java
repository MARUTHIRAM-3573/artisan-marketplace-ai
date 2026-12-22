package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.PricingRecommendationRequest;
import com.artisanmarket.ai.dto.PricingRecommendationResult;
import com.artisanmarket.common.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class PricingService {

    private final FastApiClient fastApiClient;

    public PricingService(FastApiClient fastApiClient) {
        this.fastApiClient = fastApiClient;
    }

    public PricingRecommendationResult recommendPrice(PricingRecommendationRequest request) {
        if (request == null) {
            throw new ApiException("Pricing request body is required", "bad_request", HttpStatus.BAD_REQUEST);
        }

        if (request.rawMaterialCost() == null || request.rawMaterialCost().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException("Raw material cost must be greater than zero", "bad_request", HttpStatus.BAD_REQUEST);
        }

        if (request.category() == null || request.category().isBlank()) {
            throw new ApiException("Category is required", "bad_request", HttpStatus.BAD_REQUEST);
        }

        return fastApiClient.recommendPrice(request);
    }
}
