package com.artisanmarket.users.dto;

import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;

import java.time.Instant;

public record UserResponse(
        String id,
        String name,
        String email,
        Role role,
        String preferredLanguage,
        Instant createdAt
) {
    public static UserResponse fromUser(User user) {
        return new UserResponse(
                user.getId().toString(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                user.getPreferredLanguage(),
                user.getCreatedAt()
        );
    }
}
