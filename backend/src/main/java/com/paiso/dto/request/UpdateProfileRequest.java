package com.paiso.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Phone is not here on purpose: changing the login phone needs OTP verification (not built yet). */
public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 100, message = "Full name must be at most 100 characters")
        String fullName,

        @Email(message = "Email address is not valid")
        @Size(max = 254, message = "Email address is too long")
        String email) {
}
