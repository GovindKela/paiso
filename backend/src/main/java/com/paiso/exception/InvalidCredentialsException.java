package com.paiso.exception;

import org.springframework.http.HttpStatus;

/** Same message whether the phone or the password is wrong, so attackers can't tell which. */
public class InvalidCredentialsException extends ApiException {

    public InvalidCredentialsException() {
        super(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid phone number or password.");
    }
}
