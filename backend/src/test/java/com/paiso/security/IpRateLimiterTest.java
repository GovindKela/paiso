package com.paiso.security;

import com.paiso.MutableClock;
import com.paiso.config.SecurityProperties;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class IpRateLimiterTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
    private final IpRateLimiter limiter = new IpRateLimiter(new SecurityProperties(
            null, null, null, new SecurityProperties.RateLimit(3, Duration.ofMinutes(1))), clock);

    @Test
    void blocksAfterLimitAndResetsAfterWindow() {
        assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
        assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
        assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
        assertThat(limiter.tryAcquire("1.1.1.1")).isFalse();

        assertThat(limiter.tryAcquire("2.2.2.2")).as("other IPs are independent").isTrue();

        clock.advance(Duration.ofMinutes(1));
        assertThat(limiter.tryAcquire("1.1.1.1")).isTrue();
    }
}
