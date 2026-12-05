package com.paiso.dto.response;

/** Login/refresh response body. The refresh token is never in the body; it travels as an HttpOnly cookie. */
public record AuthResponse(String accessToken, String tokenType, long expiresInSeconds, UserResponse user) {

    public static AuthResponse bearer(String accessToken, long expiresInSeconds, UserResponse user) {
        return new AuthResponse(accessToken, "Bearer", expiresInSeconds, user);
    }
}
