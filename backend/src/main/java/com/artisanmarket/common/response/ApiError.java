package com.artisanmarket.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(
        String message,
        String code,
        Integer status
) {
    public static ApiError of(String message, String code, int status) {
        return new ApiError(message, code, status);
    }

    public static ApiError of(String message, String code) {
        return new ApiError(message, code, null);
    }
}
