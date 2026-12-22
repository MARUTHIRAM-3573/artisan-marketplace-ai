package com.artisanmarket.products.controller;

import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.common.security.UserPrincipal;
import com.artisanmarket.products.dto.ProductDraftRequest;
import com.artisanmarket.products.dto.ProductResponse;
import com.artisanmarket.products.dto.ProductStatusUpdateRequest;
import com.artisanmarket.products.dto.ProductUpdateRequest;
import com.artisanmarket.products.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping({"/api/products", "/products"})
@PreAuthorize("hasRole('ARTISAN')")
public class ArtisanProductController {

    private final ProductService productService;

    public ArtisanProductController(ProductService productService) {
        this.productService = productService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> publishProduct(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProductDraftRequest request
    ) {
        ProductResponse response = productService.createAndPublishProduct(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.of(response));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> getMyProducts(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        List<ProductResponse> products = productService.getArtisanProducts(principal.getId(), page, size);
        return ResponseEntity.ok(ApiResponse.of(products));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductDetail(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        ProductResponse product = productService.getArtisanProductDetail(id, principal.getId());
        return ResponseEntity.ok(ApiResponse.of(product));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProductUpdateRequest request
    ) {
        ProductResponse updated = productService.updateProduct(id, principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.of(updated));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProductStatus(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProductStatusUpdateRequest request
    ) {
        ProductResponse updated = productService.updateProductStatus(id, principal.getId(), request.status());
        return ResponseEntity.ok(ApiResponse.of(updated));
    }
}
