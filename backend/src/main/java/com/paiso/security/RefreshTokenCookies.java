package com.paiso.security;

import com.paiso.config.SecurityProperties;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Builds the refresh-token cookie: HttpOnly (no JS access), Secure, SameSite=Strict, auth paths only. */
@Component
public class RefreshTokenCookies {

    public static final String COOKIE_NAME = "paiso_refresh";
    private static final String COOKIE_PATH = "/api/v1/auth";

    private final SecurityProperties properties;

    public RefreshTokenCookies(SecurityProperties properties) {
        this.properties = properties;
    }

    public ResponseCookie create(String refreshToken) {
        return build(refreshToken, properties.refreshToken().ttl());
    }

    public ResponseCookie clear() {
        return build("", Duration.ZERO);
    }

    private static ResponseCookie build(String value, Duration maxAge) {
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(true)
                .sameSite("Strict")
                .path(COOKIE_PATH)
                .maxAge(maxAge)
                .build();
    }
}
