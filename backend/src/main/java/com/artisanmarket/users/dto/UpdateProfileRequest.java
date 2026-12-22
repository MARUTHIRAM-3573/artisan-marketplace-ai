package com.artisanmarket.users.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(min = 1, max = 255, message = "Name must be between 1 and 255 characters")
        String name,

        @Size(min = 2, max = 16, message = "Preferred language code must be valid")
        String preferredLanguage
) {
}
