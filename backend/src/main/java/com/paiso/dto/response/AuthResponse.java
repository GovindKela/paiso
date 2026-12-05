package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Login/refresh response body. For browsers the refresh token travels only as an HttpOnly cookie and
 * {@code refreshToken} is absent; the Android app gets it here (it has no cookie jar it should rely on).
 */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UserResponse user,
        @JsonInclude(JsonInclude.Include.NON_NULL) String refreshToken) {

    public static AuthResponse bearer(String accessToken, long expiresInSeconds, UserResponse user) {
        return new AuthResponse(accessToken, "Bearer", expiresInSeconds, user, null);
    }

    public AuthResponse withRefreshToken(String token) {
        return new AuthResponse(accessToken, tokenType, expiresInSeconds, user, token);
    }

    @Override
    public String toString() {
        return "AuthResponse[user=" + user + ", tokens=****]";
    }
}
