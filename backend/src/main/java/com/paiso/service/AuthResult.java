package com.paiso.service;

import com.paiso.dto.response.AuthResponse;

/** What a successful login/refresh produces: the JSON body plus the raw refresh token for the cookie. */
public record AuthResult(AuthResponse response, String refreshToken) {

    @Override
    public String toString() {
        return "AuthResult[response=" + response.user() + ", refreshToken=****]";
    }
}
