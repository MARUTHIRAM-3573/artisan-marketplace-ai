package com.artisanmarket.products.dto;

import jakarta.validation.constraints.NotBlank;

public record BilingualTextDto(
        @NotBlank(message = "English text is required")
        String en,

        @NotBlank(message = "Hindi text is required")
        String hi
) {
    public static BilingualTextDto of(String en, String hi) {
        return new BilingualTextDto(en, hi);
    }
}
