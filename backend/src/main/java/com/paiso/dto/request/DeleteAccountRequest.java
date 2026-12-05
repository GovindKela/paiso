package com.paiso.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DeleteAccountRequest(
        @NotBlank(message = "Enter your password")
        @Size(max = 72, message = "Password is too long")
        String password,

        @NotNull(message = "Type DELETE to confirm")
        @Pattern(regexp = "DELETE", message = "Type DELETE to confirm")
        String confirmation) {

    @Override
    public String toString() {
        return "DeleteAccountRequest[****]";
    }
}
