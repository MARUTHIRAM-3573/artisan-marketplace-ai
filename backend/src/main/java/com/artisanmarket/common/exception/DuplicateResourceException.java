package com.artisanmarket.common.exception;

import org.springframework.http.HttpStatus;

public class DuplicateResourceException extends ApiException {
    public DuplicateResourceException(String message) {
        super(message, "conflict", HttpStatus.CONFLICT);
    }
}
