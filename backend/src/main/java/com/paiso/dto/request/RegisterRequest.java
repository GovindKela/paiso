package com.paiso.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.paiso.util.ValidationPatterns;

public record RegisterRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 100, message = "Full name must be at most 100 characters")
        String fullName,

        @NotBlank(message = "Phone number is required")
        @Size(max = 20, message = "Phone number is too long")
        String phone,

        @Email(message = "Email address is not valid")
        @Size(max = 254, message = "Email address is too long")
        String email,

        @NotBlank(message = "Password is required")
        @Pattern(regexp = ValidationPatterns.PASSWORD, message = ValidationPatterns.PASSWORD_MESSAGE)
        String password,

        // Boolean, not boolean: a missing field must reach validation (and its message), not fail JSON parsing.
        @NotNull(message = "Please accept the Terms and Privacy Policy")
        @AssertTrue(message = "Please accept the Terms and Privacy Policy")
        Boolean acceptedTerms) {

    @Override
    public String toString() {
        return "RegisterRequest[fullName=" + fullName + ", phone=" + phone + ", email=" + email + ", password=****]";
    }
}
