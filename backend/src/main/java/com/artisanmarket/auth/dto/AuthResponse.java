package com.artisanmarket.auth.dto;

import com.artisanmarket.users.dto.UserResponse;

public record AuthResponse(
        UserResponse user,
        String token,
        String accessToken
) {
    public static AuthResponse of(UserResponse user, String token) {
        return new AuthResponse(user, token, token);
    }
}
