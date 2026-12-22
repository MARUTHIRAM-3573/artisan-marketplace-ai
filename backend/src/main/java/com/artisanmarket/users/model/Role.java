package com.artisanmarket.users.model;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Role {
    ARTISAN,
    BUYER;

    @JsonCreator
    public static Role fromString(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Role must not be null");
        }
        return Role.valueOf(value.trim().toUpperCase());
    }

    @JsonValue
    public String toValue() {
        return this.name().toLowerCase();
    }
}
