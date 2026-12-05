package com.paiso.exception;

import org.springframework.http.HttpStatus;

/** A request that is well-formed but breaks a business rule (e.g. a date range that's too long). */
public class InvalidRequestException extends ApiException {

    public InvalidRequestException(String code, String message) {
        super(HttpStatus.BAD_REQUEST, code, message);
    }
}
