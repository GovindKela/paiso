package com.paiso.dto.request;

import com.paiso.util.ValidationPatterns;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank(message = "Enter your current password")
        @Size(max = 72, message = "Password is too long")
        String currentPassword,

        @NotBlank(message = "Enter a new password")
        @Pattern(regexp = ValidationPatterns.PASSWORD, message = ValidationPatterns.PASSWORD_MESSAGE)
        String newPassword) {

    @Override
    public String toString() {
        return "ChangePasswordRequest[****]";
    }
}
