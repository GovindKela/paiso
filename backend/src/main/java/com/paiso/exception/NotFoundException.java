package com.paiso.exception;

import org.springframework.http.HttpStatus;

/** Also used for resources owned by someone else, so their existence isn't revealed. */
public class NotFoundException extends ApiException {

    public NotFoundException(String code, String message) {
        super(HttpStatus.NOT_FOUND, code, message);
    }
}
