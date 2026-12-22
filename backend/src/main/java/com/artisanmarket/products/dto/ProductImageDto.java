package com.artisanmarket.products.dto;

import com.artisanmarket.products.model.ImageType;
import com.artisanmarket.products.model.ProductImage;

import java.util.UUID;

public record ProductImageDto(
        UUID id,
        String url,
        ImageType imageType,
        Integer displayOrder
) {
    public static ProductImageDto of(String url) {
        return new ProductImageDto(null, url, ImageType.ENHANCED, 0);
    }

    public static ProductImageDto fromEntity(ProductImage image) {
        return new ProductImageDto(
                image.getId(),
                image.getUrl(),
                image.getImageType(),
                image.getDisplayOrder()
        );
    }
}
