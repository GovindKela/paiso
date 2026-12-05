package com.paiso.controller;

import com.paiso.dto.request.ChangePasswordRequest;
import com.paiso.dto.request.DeleteAccountRequest;
import com.paiso.security.RefreshTokenCookies;
import com.paiso.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

/**
 * Signed-in account actions. They live under /api/v1/auth because the refresh cookie is scoped to
 * that path, and these need it to know which session is "this device". They require a valid
 * access token (only login/register/refresh/logout are public).
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AccountController {

    private final AccountService accountService;
    private final RefreshTokenCookies refreshTokenCookies;

    public AccountController(AccountService accountService, RefreshTokenCookies refreshTokenCookies) {
        this.accountService = accountService;
        this.refreshTokenCookies = refreshTokenCookies;
    }

    @PostMapping("/password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @CookieValue(name = RefreshTokenCookies.COOKIE_NAME, required = false) String refreshToken,
            @Valid @RequestBody ChangePasswordRequest request) {
        accountService.changePassword(userId(jwt), request, refreshToken);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sessions/logout-others")
    public Map<String, Integer> logOutOtherDevices(
            @AuthenticationPrincipal Jwt jwt,
            @CookieValue(name = RefreshTokenCookies.COOKIE_NAME, required = false) String refreshToken) {
        return Map.of("revoked", accountService.logOutOtherDevices(userId(jwt), refreshToken));
    }

    @DeleteMapping("/account")
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody DeleteAccountRequest request) {
        accountService.deleteAccount(userId(jwt), request);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookies.clear().toString())
                .build();
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
