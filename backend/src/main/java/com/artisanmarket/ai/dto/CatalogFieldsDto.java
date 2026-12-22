package com.artisanmarket.ai.dto;

import java.util.List;

public record CatalogFieldsDto(
        String titleEn,
        String titleHi,
        String descriptionEn,
        String descriptionHi,
        String category,
        List<String> materials,
        List<String> keywords
) {}
