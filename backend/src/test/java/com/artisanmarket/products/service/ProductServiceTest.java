package com.artisanmarket.products.service;

import com.artisanmarket.categories.model.Category;
import com.artisanmarket.categories.repository.CategoryRepository;
import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.products.dto.*;
import com.artisanmarket.products.model.*;
import com.artisanmarket.products.repository.ProductRepository;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private ProductService productService;

    private User artisan1;
    private User artisan2;
    private User buyer;
    private Category category;

    @BeforeEach
    void setUp() {
        artisan1 = new User("Artisan One", "artisan1@example.com", "hash", Role.ARTISAN, "en");
        artisan1.setId(UUID.randomUUID());

        artisan2 = new User("Artisan Two", "artisan2@example.com", "hash", Role.ARTISAN, "hi");
        artisan2.setId(UUID.randomUUID());

        buyer = new User("Buyer One", "buyer@example.com", "hash", Role.BUYER, "en");
        buyer.setId(UUID.randomUUID());

        category = new Category("textiles", "textiles", "Textiles", "Textiles", "वस्त्र व हथकरघा", "Desc En", "Desc Hi", "🧵");
    }

    @Test
    @DisplayName("Artisan can create and publish a valid product with correct owner, category, status, materials, keywords, images, pricing")
    void testCreateAndPublishProduct_Success() {
        ProductDraftRequest request = new ProductDraftRequest(
                BilingualTextDto.of("Handmade Shawl", "हस्तनिर्मित शॉल"),
                BilingualTextDto.of("Warm pashmina shawl", "गर्म पश्मीना शॉल"),
                "textiles",
                new BigDecimal("2500.00"),
                List.of("Wool", "Pashmina"),
                List.of("warm", "winter", "shawl"),
                "https://example.com/shawl.jpg",
                List.of(new ProductImageDto(null, "https://example.com/shawl.jpg", ImageType.ENHANCED, 0)),
                new PricingInfoDto(new BigDecimal("1000.00"), new BigDecimal("2000.00"), new BigDecimal("3000.00"), new BigDecimal("2500.00"), "High quality pashmina")
        );

        when(userRepository.findById(artisan1.getId())).thenReturn(Optional.of(artisan1));
        when(categoryRepository.findById("textiles")).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product p = invocation.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });

        ProductResponse response = productService.createAndPublishProduct(artisan1.getId(), request);

        assertThat(response).isNotNull();
        assertThat(response.artisanId()).isEqualTo(artisan1.getId());
        assertThat(response.artisanName()).isEqualTo("Artisan One");
        assertThat(response.category()).isEqualTo("textiles");
        assertThat(response.status()).isEqualTo(ProductStatus.PUBLISHED);
        assertThat(response.finalPrice()).isEqualByComparingTo("2500.00");
        assertThat(response.materials()).containsExactly("Wool", "Pashmina");
        assertThat(response.keywords()).containsExactly("warm", "winter", "shawl");
        assertThat(response.title().en()).isEqualTo("Handmade Shawl");
        assertThat(response.title().hi()).isEqualTo("हस्तनिर्मित शॉल");
        assertThat(response.description().en()).isEqualTo("Warm pashmina shawl");
        assertThat(response.description().hi()).isEqualTo("गर्म पश्मीना शॉल");
        assertThat(response.images()).hasSize(1);
        assertThat(response.pricing()).isNotNull();
        assertThat(response.pricing().recommendedPrice()).isEqualByComparingTo("2500.00");

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        Product saved = captor.getValue();
        assertThat(saved.getStatus()).isEqualTo(ProductStatus.PUBLISHED);
        assertThat(saved.getPublishedAt()).isNotNull();
        assertThat(saved.getArtisan()).isEqualTo(artisan1);
    }

    @Test
    @DisplayName("Non-artisan role cannot publish a product")
    void testCreateAndPublishProduct_NonArtisanRoleRejected() {
        ProductDraftRequest request = new ProductDraftRequest(
                BilingualTextDto.of("Item", "आइटम"),
                BilingualTextDto.of("Desc", "विवरण"),
                "textiles",
                new BigDecimal("100.00"),
                List.of(),
                List.of(),
                null,
                null,
                null
        );

        when(userRepository.findById(buyer.getId())).thenReturn(Optional.of(buyer));

        assertThatThrownBy(() -> productService.createAndPublishProduct(buyer.getId(), request))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "forbidden")
                .hasFieldOrPropertyWithValue("status", HttpStatus.FORBIDDEN);

        verify(productRepository, never()).save(any());
    }

    @Test
    @DisplayName("Publishing with unknown category throws BAD_REQUEST")
    void testCreateAndPublishProduct_CategoryNotFound() {
        ProductDraftRequest request = new ProductDraftRequest(
                BilingualTextDto.of("Item", "आइटम"),
                BilingualTextDto.of("Desc", "विवरण"),
                "nonexistent-category",
                new BigDecimal("100.00"),
                List.of(),
                List.of(),
                null,
                null,
                null
        );

        when(userRepository.findById(artisan1.getId())).thenReturn(Optional.of(artisan1));
        when(categoryRepository.findById("nonexistent-category")).thenReturn(Optional.empty());
        when(categoryRepository.findBySlug("nonexistent-category")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.createAndPublishProduct(artisan1.getId(), request))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "category_not_found")
                .hasFieldOrPropertyWithValue("status", HttpStatus.BAD_REQUEST);

        verify(productRepository, never()).save(any());
    }

    @Test
    @DisplayName("Artisan can update own product")
    void testUpdateProduct_OwnerSuccess() {
        Product product = new Product(artisan1, category, new BigDecimal("1000.00"));
        product.setId(UUID.randomUUID());
        product.addCatalogI18n(new ProductCatalogI18n(product, "en", "Old Title", "Old Desc"));
        product.addCatalogI18n(new ProductCatalogI18n(product, "hi", "पुराना शीर्षक", "पुराना विवरण"));

        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateRequest updateRequest = new ProductUpdateRequest(
                BilingualTextDto.of("New Title", "नया शीर्षक"),
                BilingualTextDto.of("New Desc", "नया विवरण"),
                null,
                new BigDecimal("1200.00"),
                List.of("Silk"),
                List.of("silk", "saree"),
                null,
                null
        );

        ProductResponse response = productService.updateProduct(product.getId(), artisan1.getId(), updateRequest);

        assertThat(response.title().en()).isEqualTo("New Title");
        assertThat(response.title().hi()).isEqualTo("नया शीर्षक");
        assertThat(response.description().en()).isEqualTo("New Desc");
        assertThat(response.description().hi()).isEqualTo("नया विवरण");
        assertThat(response.finalPrice()).isEqualByComparingTo("1200.00");
        assertThat(response.materials()).containsExactly("Silk");
    }

    @Test
    @DisplayName("Artisan cannot update another artisan's product")
    void testUpdateProduct_NotOwnerThrowsForbidden() {
        Product product = new Product(artisan1, category, new BigDecimal("1000.00"));
        product.setId(UUID.randomUUID());

        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));

        ProductUpdateRequest updateRequest = new ProductUpdateRequest(
                BilingualTextDto.of("Hacked Title", "हैक किया गया"),
                null,
                null,
                new BigDecimal("1.00"),
                null,
                null,
                null,
                null
        );

        assertThatThrownBy(() -> productService.updateProduct(product.getId(), artisan2.getId(), updateRequest))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "forbidden")
                .hasFieldOrPropertyWithValue("status", HttpStatus.FORBIDDEN);

        verify(productRepository, never()).save(any());
    }

    @Test
    @DisplayName("Artisan can unpublish and republish own product")
    void testUpdateProductStatus_OwnerCanTogglePublishedAndUnpublished() {
        Product product = new Product(artisan1, category, new BigDecimal("1000.00"));
        product.setId(UUID.randomUUID());
        product.setStatus(ProductStatus.PUBLISHED);

        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

        // 1. Unpublish
        ProductResponse unpublished = productService.updateProductStatus(product.getId(), artisan1.getId(), ProductStatus.UNPUBLISHED);
        assertThat(unpublished.status()).isEqualTo(ProductStatus.UNPUBLISHED);

        // 2. Republish
        ProductResponse republished = productService.updateProductStatus(product.getId(), artisan1.getId(), ProductStatus.PUBLISHED);
        assertThat(republished.status()).isEqualTo(ProductStatus.PUBLISHED);
    }

    @Test
    @DisplayName("Artisan cannot change another artisan's product status")
    void testUpdateProductStatus_NotOwnerThrowsForbidden() {
        Product product = new Product(artisan1, category, new BigDecimal("1000.00"));
        product.setId(UUID.randomUUID());

        when(productRepository.findById(product.getId())).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.updateProductStatus(product.getId(), artisan2.getId(), ProductStatus.UNPUBLISHED))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "forbidden")
                .hasFieldOrPropertyWithValue("status", HttpStatus.FORBIDDEN);

        verify(productRepository, never()).save(any());
    }

    @Test
    @DisplayName("Accessing nonexistent product throws NOT_FOUND")
    void testGetProductDetail_NotFoundThrowsException() {
        UUID randomId = UUID.randomUUID();
        when(productRepository.findById(randomId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getArtisanProductDetail(randomId, artisan1.getId()))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("code", "not_found")
                .hasFieldOrPropertyWithValue("status", HttpStatus.NOT_FOUND);
    }
}
