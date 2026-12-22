package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.PriceRangeDto;
import com.artisanmarket.ai.dto.PricingRecommendationRequest;
import com.artisanmarket.ai.dto.PricingRecommendationResult;
import com.artisanmarket.common.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PricingServiceTest {

    @Mock
    private FastApiClient fastApiClient;

    private PricingService pricingService;

    @BeforeEach
    void setUp() {
        pricingService = new PricingService(fastApiClient);
    }

    @Test
    void recommendPrice_success() {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(500.0),
                "textiles",
                List.of("Silk"),
                List.of("handwoven")
        );

        PricingRecommendationResult mockResult = PricingRecommendationResult.done(
                BigDecimal.valueOf(950),
                BigDecimal.valueOf(1400),
                BigDecimal.valueOf(1120),
                "Calculated based on textiles benchmark"
        );

        when(fastApiClient.recommendPrice(any(PricingRecommendationRequest.class))).thenReturn(mockResult);

        PricingRecommendationResult result = pricingService.recommendPrice(request);

        assertNotNull(result);
        assertEquals("done", result.status());
        assertEquals(BigDecimal.valueOf(1120), result.recommendedPrice());
        assertEquals(BigDecimal.valueOf(950), result.suggestedRange().min());
        assertEquals(BigDecimal.valueOf(1400), result.suggestedRange().max());
        verify(fastApiClient, times(1)).recommendPrice(request);
    }

    @Test
    void recommendPrice_nullRequest_throwsBadRequest() {
        ApiException ex = assertThrows(ApiException.class, () -> pricingService.recommendPrice(null));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("bad_request", ex.getCode());
    }

    @Test
    void recommendPrice_zeroCost_throwsBadRequest() {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.ZERO,
                "pottery",
                List.of(),
                List.of()
        );

        ApiException ex = assertThrows(ApiException.class, () -> pricingService.recommendPrice(request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("greater than zero"));
    }

    @Test
    void recommendPrice_missingCategory_throwsBadRequest() {
        PricingRecommendationRequest request = new PricingRecommendationRequest(
                BigDecimal.valueOf(250),
                "   ",
                List.of(),
                List.of()
        );

        ApiException ex = assertThrows(ApiException.class, () -> pricingService.recommendPrice(request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("Category is required"));
    }
}
