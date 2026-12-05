package com.paiso.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

/**
 * Typed binding for all {@code paiso.security.*} properties. Validated at startup so the
 * application refuses to boot with missing or unsafe security settings.
 */
@Validated
@ConfigurationProperties(prefix = "paiso.security")
public record SecurityProperties(
        @Valid @NotNull Jwt jwt,
        @Valid @NotNull RefreshToken refreshToken,
        @Valid @NotNull Login login,
        @Valid @NotNull RateLimit rateLimit) {

    public record Jwt(@NotBlank String secret, @NotBlank String issuer, @NotNull Duration accessTokenTtl) {
    }

    public record RefreshToken(@NotNull Duration ttl) {
    }

    public record Login(@Min(1) int maxFailedAttempts, @NotNull Duration lockoutDuration) {
    }

    public record RateLimit(@Min(1) int requestsPerWindow, @NotNull Duration window) {
    }
}
