package com.paiso.util;

/** Rules shared by more than one request DTO. */
public final class ValidationPatterns {

    /**
     * 8-72 printable ASCII characters with upper, lower, digit and special. ASCII-only keeps the
     * password within BCrypt's 72-byte input limit.
     */
    public static final String PASSWORD = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9])[\\x20-\\x7E]{8,72}$";
    public static final String PASSWORD_MESSAGE =
            "Password must be 8-72 characters and include an uppercase letter, a lowercase letter, a digit and a special character";

    private ValidationPatterns() {
    }
}
