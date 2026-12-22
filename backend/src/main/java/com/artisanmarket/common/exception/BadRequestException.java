package com.artisanmarket.common.exception;

import org.springframework.http.HttpStatus;

public class BadRequestException extends ApiException {
    public BadRequestException(String message) {
        super(message, "request", HttpStatus.BAD_REQUEST);
    }

    public BadRequestException(String message, String code) {
        super(message, code, HttpStatus.BAD_REQUEST);
    }
}
