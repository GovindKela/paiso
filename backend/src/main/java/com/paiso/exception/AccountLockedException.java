package com.paiso.exception;

import org.springframework.http.HttpStatus;

public class AccountLockedException extends ApiException {

    private final long retryAfterSeconds;

    public AccountLockedException(long retryAfterSeconds) {
        super(HttpStatus.LOCKED, "ACCOUNT_LOCKED",
                "Too many failed login attempts. Please try again in " + Math.max(1, (retryAfterSeconds + 59) / 60) + " minute(s).");
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
