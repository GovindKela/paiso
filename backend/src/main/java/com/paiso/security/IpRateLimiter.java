package com.paiso.security;

import com.paiso.config.SecurityProperties;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fixed-window request counter per client key (IP).
 * shortcut: in-memory, so limits are per app instance; move to Redis/Bucket4j when running more than one instance.
 */
@Component
public class IpRateLimiter {

    private record Window(Instant start, int count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final int limit;
    private final Duration windowLength;
    private final Clock clock;
    private volatile Instant lastSweep;

    public IpRateLimiter(SecurityProperties properties, Clock clock) {
        this.limit = properties.rateLimit().requestsPerWindow();
        this.windowLength = properties.rateLimit().window();
        this.clock = clock;
        this.lastSweep = clock.instant();
    }

    /** @return true if the request is allowed, false if the key is over its limit for the current window */
    public boolean tryAcquire(String key) {
        Instant now = clock.instant();
        sweepExpired(now);
        Window window = windows.compute(key, (k, current) ->
                current == null || isExpired(current, now) ? new Window(now, 1) : new Window(current.start(), current.count() + 1));
        return window.count() <= limit;
    }

    public long retryAfterSeconds() {
        return windowLength.toSeconds();
    }

    /** Keeps memory bounded: drops finished windows at most once per window length. */
    private void sweepExpired(Instant now) {
        if (now.isBefore(lastSweep.plus(windowLength))) {
            return;
        }
        lastSweep = now;
        windows.values().removeIf(w -> isExpired(w, now));
    }

    private boolean isExpired(Window window, Instant now) {
        return !now.isBefore(window.start().plus(windowLength));
    }
}
