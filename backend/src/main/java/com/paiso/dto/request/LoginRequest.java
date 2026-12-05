package com.paiso.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Phone number is required")
        @Size(max = 20, message = "Phone number is too long")
        String phone,

        @NotBlank(message = "Password is required")
        @Size(max = 72, message = "Password is too long")
        String password) {

    @Override
    public String toString() {
        return "LoginRequest[phone=" + phone + ", password=****]";
    }
}
