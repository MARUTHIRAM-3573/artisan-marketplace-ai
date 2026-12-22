package com.artisanmarket.common.exception;

import org.springframework.http.HttpStatus;

public class ResourceNotFoundException extends ApiException {
    public ResourceNotFoundException(String message) {
        super(message, "not_found", HttpStatus.NOT_FOUND);
    }
}
