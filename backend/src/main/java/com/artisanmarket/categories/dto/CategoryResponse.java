package com.artisanmarket.categories.dto;

import com.artisanmarket.categories.model.Category;
import com.artisanmarket.common.response.LocalizedText;

public record CategoryResponse(
        String id,
        String slug,
        LocalizedText name,
        LocalizedText description,
        String icon
) {
    public static CategoryResponse fromCategory(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getSlug(),
                LocalizedText.of(category.getNameEn(), category.getNameHi()),
                LocalizedText.of(category.getDescriptionEn(), category.getDescriptionHi()),
                category.getIcon()
        );
    }
}
