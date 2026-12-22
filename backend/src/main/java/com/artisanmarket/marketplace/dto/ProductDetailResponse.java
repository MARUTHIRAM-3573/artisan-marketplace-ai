package com.artisanmarket.marketplace.dto;

import com.artisanmarket.common.response.LocalizedText;
import com.artisanmarket.products.dto.PricingInfoDto;
import com.artisanmarket.products.dto.ProductImageDto;
import com.artisanmarket.products.model.ImageType;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductImage;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record ProductDetailResponse(
        UUID id,
        LocalizedText title,
        LocalizedText description,
        BigDecimal price,
        BigDecimal finalPrice,
        String category,
        String categoryId,
        List<String> materials,
        List<String> keywords,
        String artisanName,
        UUID artisanId,
        String imageUrl,
        List<ProductImageDto> images,
        PricingInfoDto pricing,
        Boolean inStock,
        Instant publishedAt
) {
    public static ProductDetailResponse fromEntity(Product product) {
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

        return new ProductDetailResponse(
                product.getId(),
                LocalizedText.of(titleEn, titleHi),
                LocalizedText.of(descEn, descHi),
                product.getFinalPrice(),
                product.getFinalPrice(),
                categorySlug != null ? categorySlug : categoryId,
                categoryId,
                product.getMaterials(),
                product.getKeywords(),
                artisanName,
                artisanId,
                primaryImageUrl,
                imageDtos,
                PricingInfoDto.fromEntity(product.getPricingInfo()),
                true,
                product.getPublishedAt()
        );
    }
}
