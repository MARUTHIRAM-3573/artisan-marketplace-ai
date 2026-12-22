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
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(
            ProductRepository productRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository
    ) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    public ProductResponse createAndPublishProduct(UUID artisanId, ProductDraftRequest request) {
        User artisan = userRepository.findById(artisanId)
                .orElseThrow(() -> new ApiException("Artisan not found", "not_found", HttpStatus.NOT_FOUND));

        if (artisan.getRole() != Role.ARTISAN) {
            throw new ApiException("Only artisans can publish products", "forbidden", HttpStatus.FORBIDDEN);
        }

        Category category = findCategory(request.category());

        Product product = new Product(artisan, category, request.price());
        product.setStatus(ProductStatus.PUBLISHED);
        product.setPublishedAt(Instant.now());
        product.setMaterials(request.materials());
        product.setKeywords(request.keywords());

        // Process images
        if (request.images() != null && !request.images().isEmpty()) {
            for (ProductImageDto imageDto : request.images()) {
                ImageType type = imageDto.imageType() != null ? imageDto.imageType() : ImageType.ENHANCED;
                int order = imageDto.displayOrder() != null ? imageDto.displayOrder() : 0;
                product.addImage(new ProductImage(product, type, imageDto.url(), order));
            }
        } else if (request.imageUri() != null && !request.imageUri().isBlank()) {
            product.addImage(new ProductImage(product, ImageType.ENHANCED, request.imageUri(), 0));
        }

        // Process bilingual catalog text (en, hi)
        if (request.title() != null && request.description() != null) {
            product.addCatalogI18n(new ProductCatalogI18n(product, "en", request.title().en(), request.description().en()));
            product.addCatalogI18n(new ProductCatalogI18n(product, "hi", request.title().hi(), request.description().hi()));
        }

        // Process pricing info snapshot
        if (request.pricing() != null) {
            PricingInfoDto pricingDto = request.pricing();
            PricingInfo pricingInfo = new PricingInfo(
                    product,
                    pricingDto.rawMaterialCost(),
                    pricingDto.suggestedMin(),
                    pricingDto.suggestedMax(),
                    pricingDto.recommendedPrice(),
                    pricingDto.reasoning()
            );
            product.setPricingInfo(pricingInfo);
        }

        Product savedProduct = productRepository.save(product);
        return ProductResponse.fromEntity(savedProduct);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getArtisanProducts(UUID artisanId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        return productRepository.findByArtisanIdOrderByCreatedAtDesc(artisanId, pageable)
                .map(ProductResponse::fromEntity)
                .getContent();
    }

    @Transactional(readOnly = true)
    public ProductResponse getArtisanProductDetail(UUID productId, UUID artisanId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException("Product not found", "not_found", HttpStatus.NOT_FOUND));

        verifyOwnership(product, artisanId);

        return ProductResponse.fromEntity(product);
    }

    public ProductResponse updateProduct(UUID productId, UUID artisanId, ProductUpdateRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException("Product not found", "not_found", HttpStatus.NOT_FOUND));

        verifyOwnership(product, artisanId);

        if (request.category() != null && !request.category().isBlank()) {
            product.setCategory(findCategory(request.category()));
        }

        if (request.price() != null) {
            product.setFinalPrice(request.price());
        }

        if (request.materials() != null) {
            product.setMaterials(request.materials());
        }

        if (request.keywords() != null) {
            product.setKeywords(request.keywords());
        }

        if (request.title() != null || request.description() != null) {
            for (ProductCatalogI18n i18n : product.getCatalogI18nList()) {
                if ("en".equalsIgnoreCase(i18n.getLanguage())) {
                    if (request.title() != null && request.title().en() != null) {
                        i18n.setTitle(request.title().en());
                    }
                    if (request.description() != null && request.description().en() != null) {
                        i18n.setDescription(request.description().en());
                    }
                } else if ("hi".equalsIgnoreCase(i18n.getLanguage())) {
                    if (request.title() != null && request.title().hi() != null) {
                        i18n.setTitle(request.title().hi());
                    }
                    if (request.description() != null && request.description().hi() != null) {
                        i18n.setDescription(request.description().hi());
                    }
                }
            }
        }

        if (request.images() != null) {
            product.getImages().clear();
            for (ProductImageDto imageDto : request.images()) {
                ImageType type = imageDto.imageType() != null ? imageDto.imageType() : ImageType.ENHANCED;
                int order = imageDto.displayOrder() != null ? imageDto.displayOrder() : 0;
                product.addImage(new ProductImage(product, type, imageDto.url(), order));
            }
        } else if (request.imageUri() != null && !request.imageUri().isBlank()) {
            product.getImages().clear();
            product.addImage(new ProductImage(product, ImageType.ENHANCED, request.imageUri(), 0));
        }

        product.setUpdatedAt(Instant.now());
        Product savedProduct = productRepository.save(product);
        return ProductResponse.fromEntity(savedProduct);
    }

    public ProductResponse updateProductStatus(UUID productId, UUID artisanId, ProductStatus newStatus) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException("Product not found", "not_found", HttpStatus.NOT_FOUND));

        verifyOwnership(product, artisanId);

        product.setStatus(newStatus);
        if (newStatus == ProductStatus.PUBLISHED && product.getPublishedAt() == null) {
            product.setPublishedAt(Instant.now());
        }
        product.setUpdatedAt(Instant.now());

        Product savedProduct = productRepository.save(product);
        return ProductResponse.fromEntity(savedProduct);
    }

    private void verifyOwnership(Product product, UUID artisanId) {
        if (!product.getArtisan().getId().equals(artisanId)) {
            throw new ApiException("You do not have permission to access this product", "forbidden", HttpStatus.FORBIDDEN);
        }
    }

    private Category findCategory(String categoryKey) {
        if (categoryKey == null || categoryKey.isBlank()) {
            throw new ApiException("Category is required", "category_required", HttpStatus.BAD_REQUEST);
        }
        return categoryRepository.findById(categoryKey)
                .or(() -> categoryRepository.findBySlug(categoryKey))
                .orElseThrow(() -> new ApiException("Category not found: " + categoryKey, "category_not_found", HttpStatus.BAD_REQUEST));
    }
}
