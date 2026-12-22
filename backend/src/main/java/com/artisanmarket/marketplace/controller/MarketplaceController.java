package com.artisanmarket.marketplace.controller;

import com.artisanmarket.categories.dto.CategoryResponse;
import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.marketplace.dto.ProductDetailResponse;
import com.artisanmarket.marketplace.dto.ProductSummaryResponse;
import com.artisanmarket.marketplace.service.MarketplaceQueryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping({"/api/marketplace", "/marketplace"})
public class MarketplaceController {

    private final MarketplaceQueryService marketplaceQueryService;

    public MarketplaceController(MarketplaceQueryService marketplaceQueryService) {
        this.marketplaceQueryService = marketplaceQueryService;
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<ProductSummaryResponse>>> listProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String q
    ) {
        List<ProductSummaryResponse> products = marketplaceQueryService.getPublishedProducts(page, size, categoryId, q);
        return ResponseEntity.ok(ApiResponse.of(products));
    }

    @GetMapping("/products/{id}")
    public ResponseEntity<ApiResponse<ProductDetailResponse>> getProductDetail(@PathVariable UUID id) {
        ProductDetailResponse detail = marketplaceQueryService.getPublishedProductDetail(id);
        return ResponseEntity.ok(ApiResponse.of(detail));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryResponse>>> getCategories() {
        List<CategoryResponse> categories = marketplaceQueryService.getMarketplaceCategories();
        return ResponseEntity.ok(ApiResponse.of(categories));
    }
}
