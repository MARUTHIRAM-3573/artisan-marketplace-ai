package com.artisanmarket.products.dto;

import com.artisanmarket.products.model.ImageType;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductImage;
import com.artisanmarket.products.model.ProductStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record ProductResponse(
        UUID id,
        UUID artisanId,
        String artisanName,
        String category,
        String categoryId,
        BilingualTextDto title,
        BilingualTextDto description,
        BigDecimal finalPrice,
        BigDecimal price,
        ProductStatus status,
        List<String> materials,
        List<String> keywords,
        List<ProductImageDto> images,
        String imageUrl,
        PricingInfoDto pricing,
        Instant createdAt,
        Instant updatedAt,
        Instant publishedAt
) {
    public static ProductResponse fromEntity(Product product) {
        String titleEn = "";
        String titleHi = "";
        String descEn = "";
        String descHi = "";

        if (product.getCatalogI18nList() != null) {
            for (ProductCatalogI18n i18n : product.getCatalogI18nList()) {
                if ("en".equalsIgnoreCase(i18n.getLanguage())) {
                    titleEn = i18n.getTitle();
                    descEn = i18n.getDescription();
                } else if ("hi".equalsIgnoreCase(i18n.getLanguage())) {
                    titleHi = i18n.getTitle();
                    descHi = i18n.getDescription();
                }
            }
        }

        BilingualTextDto title = new BilingualTextDto(titleEn, titleHi);
        BilingualTextDto description = new BilingualTextDto(descEn, descHi);

        List<ProductImageDto> imageDtos = product.getImages() != null
                ? product.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getDisplayOrder))
                .map(ProductImageDto::fromEntity)
                .toList()
                : List.of();

        String primaryImageUrl = null;
        if (!imageDtos.isEmpty()) {
            primaryImageUrl = imageDtos.stream()
                    .filter(img -> img.imageType() == ImageType.ENHANCED)
                    .map(ProductImageDto::url)
                    .findFirst()
                    .orElse(imageDtos.get(0).url());
        }

        String categoryId = product.getCategory() != null ? product.getCategory().getId() : null;
        String categorySlug = product.getCategory() != null ? product.getCategory().getSlug() : null;
        String artisanName = product.getArtisan() != null ? product.getArtisan().getName() : null;
        UUID artisanId = product.getArtisan() != null ? product.getArtisan().getId() : null;

        return new ProductResponse(
                product.getId(),
                artisanId,
                artisanName,
                categorySlug != null ? categorySlug : categoryId,
                categoryId,
                title,
                description,
                product.getFinalPrice(),
                product.getFinalPrice(),
                product.getStatus(),
                product.getMaterials(),
                product.getKeywords(),
                imageDtos,
                primaryImageUrl,
                PricingInfoDto.fromEntity(product.getPricingInfo()),
                product.getCreatedAt(),
                product.getUpdatedAt(),
                product.getPublishedAt()
        );
    }
}
