package com.paiso.exception;

import org.springframework.http.HttpStatus;

public class InvalidPhoneNumberException extends ApiException {

    public InvalidPhoneNumberException() {
        super(HttpStatus.BAD_REQUEST, "INVALID_PHONE", "Phone number is not valid. Include the country code, e.g. +91 98765 43210.");
    }
}
