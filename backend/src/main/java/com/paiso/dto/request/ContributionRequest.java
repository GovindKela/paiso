package com.paiso.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record ContributionRequest(
        @NotNull(message = "Choose add or withdraw")
        Type type,

        @NotNull(message = "Enter an amount")
        @DecimalMin(value = "1.00", message = "Amount must be at least 1")
        @DecimalMax(value = "10000000.00", message = "Amount is too large")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal amount) {

    public enum Type { ADD, WITHDRAW }
}
