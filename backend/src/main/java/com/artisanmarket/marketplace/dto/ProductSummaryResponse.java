package com.artisanmarket.marketplace.dto;

import com.artisanmarket.common.response.LocalizedText;
import com.artisanmarket.products.model.ImageType;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductImage;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record ProductSummaryResponse(
        UUID id,
        LocalizedText title,
        LocalizedText description,
        BigDecimal price,
        String category,
        String categoryId,
        String artisanName,
        String imageUrl,
        List<String> materials,
        Instant publishedAt
) {
    public static ProductSummaryResponse fromEntity(Product product) {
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

        String primaryImageUrl = null;
        if (product.getImages() != null && !product.getImages().isEmpty()) {
            primaryImageUrl = product.getImages().stream()
                    .sorted(Comparator.comparingInt(ProductImage::getDisplayOrder))
                    .filter(img -> img.getImageType() == ImageType.ENHANCED)
                    .map(ProductImage::getUrl)
                    .findFirst()
                    .orElseGet(() -> product.getImages().get(0).getUrl());
        }

        String categoryId = product.getCategory() != null ? product.getCategory().getId() : null;
        String categorySlug = product.getCategory() != null ? product.getCategory().getSlug() : null;
        String artisanName = product.getArtisan() != null ? product.getArtisan().getName() : null;

        return new ProductSummaryResponse(
                product.getId(),
                LocalizedText.of(titleEn, titleHi),
                LocalizedText.of(descEn, descHi),
                product.getFinalPrice(),
                categorySlug != null ? categorySlug : categoryId,
                categoryId,
                artisanName,
                primaryImageUrl,
                product.getMaterials(),
                product.getPublishedAt()
        );
    }
}
