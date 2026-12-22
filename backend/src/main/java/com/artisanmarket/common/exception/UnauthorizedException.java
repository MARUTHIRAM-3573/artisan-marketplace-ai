package com.artisanmarket.common.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedException extends ApiException {
    public UnauthorizedException(String message) {
        super(message, "unauthorized", HttpStatus.UNAUTHORIZED);
    }
}
