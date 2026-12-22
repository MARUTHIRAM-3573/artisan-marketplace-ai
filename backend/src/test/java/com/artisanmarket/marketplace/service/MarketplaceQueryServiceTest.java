package com.artisanmarket.marketplace.service;

import com.artisanmarket.categories.dto.CategoryResponse;
import com.artisanmarket.categories.model.Category;
import com.artisanmarket.categories.service.CategoryService;
import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.common.response.LocalizedText;
import com.artisanmarket.marketplace.dto.ProductDetailResponse;
import com.artisanmarket.marketplace.dto.ProductSummaryResponse;
import com.artisanmarket.products.model.*;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MarketplaceQueryServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryService categoryService;

    @InjectMocks
    private MarketplaceQueryService marketplaceQueryService;

    private User artisan;
    private Category category;
    private Product publishedProduct;
    private Product unpublishedProduct;

    @BeforeEach
    void setUp() {
        artisan = new User("Ramesh Potter", "ramesh@test.in", "hash", Role.ARTISAN, "hi");
        artisan.setId(UUID.randomUUID());

        category = new Category("pottery", "pottery", "Pottery", "Pottery", "मिट्टी के बर्तन", "Desc En", "Desc Hi", "🏺");

        publishedProduct = new Product(artisan, category, new BigDecimal("450.00"));
        publishedProduct.setId(UUID.randomUUID());
        publishedProduct.setStatus(ProductStatus.PUBLISHED);
        publishedProduct.setPublishedAt(Instant.now());
        publishedProduct.setMaterials(List.of("Clay", "Glaze"));
        publishedProduct.setKeywords(List.of("pottery", "cup"));
        publishedProduct.addCatalogI18n(new ProductCatalogI18n(publishedProduct, "en", "Clay Mug", "Handmade clay mug"));
        publishedProduct.addCatalogI18n(new ProductCatalogI18n(publishedProduct, "hi", "मिट्टी का मग", "हस्तनिर्मित मिट्टी का मग"));
        publishedProduct.addImage(new ProductImage(publishedProduct, ImageType.ENHANCED, "https://example.com/mug.jpg", 0));

        unpublishedProduct = new Product(artisan, category, new BigDecimal("900.00"));
        unpublishedProduct.setId(UUID.randomUUID());
        unpublishedProduct.setStatus(ProductStatus.UNPUBLISHED);
    }

    @Test
    @DisplayName("getPublishedProducts returns mapped summary DTOs for published products")
    void testGetPublishedProducts_ReturnsPublishedSummaries() {
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(publishedProduct)));

        List<ProductSummaryResponse> result = marketplaceQueryService.getPublishedProducts(0, 20, null, null);

        assertThat(result).hasSize(1);
        ProductSummaryResponse item = result.get(0);
        assertThat(item.id()).isEqualTo(publishedProduct.getId());
        assertThat(item.title().en()).isEqualTo("Clay Mug");
        assertThat(item.title().hi()).isEqualTo("मिट्टी का मग");
        assertThat(item.price()).isEqualByComparingTo("450.00");
        assertThat(item.category()).isEqualTo("pottery");
        assertThat(item.artisanName()).isEqualTo("Ramesh Potter");
        assertThat(item.imageUrl()).isEqualTo("https://example.com/mug.jpg");
        assertThat(item.materials()).containsExactly("Clay", "Glaze");
    }

    @Test
    @DisplayName("getPublishedProductDetail returns full detail for published product")
    void testGetPublishedProductDetail_PublishedProductSuccess() {
        when(productRepository.findByIdAndStatus(publishedProduct.getId(), ProductStatus.PUBLISHED))
                .thenReturn(Optional.of(publishedProduct));

        ProductDetailResponse detail = marketplaceQueryService.getPublishedProductDetail(publishedProduct.getId());

        assertThat(detail).isNotNull();
        assertThat(detail.id()).isEqualTo(publishedProduct.getId());
        assertThat(detail.title().en()).isEqualTo("Clay Mug");
        assertThat(detail.title().hi()).isEqualTo("मिट्टी का मग");
        assertThat(detail.price()).isEqualByComparingTo("450.00");
        assertThat(detail.category()).isEqualTo("pottery");
        assertThat(detail.artisanName()).isEqualTo("Ramesh Potter");
        assertThat(detail.artisanId()).isEqualTo(artisan.getId());
        assertThat(detail.imageUrl()).isEqualTo("https://example.com/mug.jpg");
        assertThat(detail.inStock()).isTrue();
    }

    @Test
    @DisplayName("getPublishedProductDetail throws 404 NOT_FOUND when product is unpublished")
    void testGetPublishedProductDetail_UnpublishedThrowsNotFound() {
        when(productRepository.findByIdAndStatus(unpublishedProduct.getId(), ProductStatus.PUBLISHED))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> marketplaceQueryService.getPublishedProductDetail(unpublishedProduct.getId()))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "not_found")
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("getPublishedProductDetail throws 404 NOT_FOUND when product does not exist")
    void testGetPublishedProductDetail_NonexistentThrowsNotFound() {
        UUID randomId = UUID.randomUUID();
        when(productRepository.findByIdAndStatus(randomId, ProductStatus.PUBLISHED))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> marketplaceQueryService.getPublishedProductDetail(randomId))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "not_found")
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("getMarketplaceCategories delegates to categoryService.getAllCategories")
    void testGetMarketplaceCategories_DelegatesSuccessfully() {
        CategoryResponse catDto = new CategoryResponse("pottery", "pottery", LocalizedText.of("Pottery", "मिट्टी के बर्तन"), LocalizedText.of("Desc En", "Desc Hi"), "🏺");
        when(categoryService.getAllCategories()).thenReturn(List.of(catDto));

        List<CategoryResponse> categories = marketplaceQueryService.getMarketplaceCategories();

        assertThat(categories).hasSize(1);
        assertThat(categories.get(0).id()).isEqualTo("pottery");
        verify(categoryService).getAllCategories();
    }
}
