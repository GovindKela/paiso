package com.paiso.controller;

import com.paiso.dto.request.LoginRequest;
import com.paiso.dto.request.RegisterRequest;
import com.paiso.dto.response.AuthResponse;
import com.paiso.dto.response.UserResponse;
import com.paiso.security.RefreshTokenCookies;
import com.paiso.service.AuthResult;
import com.paiso.service.AuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Browsers get the refresh token as an HttpOnly cookie. The Android app (header
 * {@code X-Paiso-Client: android}) gets it in the response body instead and stores it in the Android
 * Keystore; it sends it back in the body to refresh or log out. Cookies don't suit a native app, and
 * Secure cookies aren't sent at all over the plain-HTTP dev connection.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    static final String CLIENT_HEADER = "X-Paiso-Client";
    private static final String ANDROID = "android";

    private final AuthService authService;
    private final RefreshTokenCookies refreshTokenCookies;

    public AuthController(AuthService authService, RefreshTokenCookies refreshTokenCookies) {
        this.authService = authService;
        this.refreshTokenCookies = refreshTokenCookies;
    }

    /** Body for app refresh/logout. Optional: browsers send the cookie instead. */
    public record RefreshTokenBody(@Size(max = 100) String refreshToken) {
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestHeader(name = CLIENT_HEADER, required = false) String client,
                                              @Valid @RequestBody LoginRequest request) {
        return respond(client, authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @RequestHeader(name = CLIENT_HEADER, required = false) String client,
            @CookieValue(name = RefreshTokenCookies.COOKIE_NAME, required = false) String cookieToken,
            @Valid @RequestBody(required = false) RefreshTokenBody body) {
        return respond(client, authService.refresh(pick(cookieToken, body)));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = RefreshTokenCookies.COOKIE_NAME, required = false) String cookieToken,
            @Valid @RequestBody(required = false) RefreshTokenBody body) {
        authService.logout(pick(cookieToken, body));
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookies.clear().toString())
                .build();
    }

    private static String pick(String cookieToken, RefreshTokenBody body) {
        return cookieToken != null ? cookieToken : body == null ? null : body.refreshToken();
    }

    private ResponseEntity<AuthResponse> respond(String client, AuthResult result) {
        if (ANDROID.equalsIgnoreCase(client)) {
            return ResponseEntity.ok(result.response().withRefreshToken(result.refreshToken()));
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookies.create(result.refreshToken()).toString())
                .body(result.response());
    }
}
