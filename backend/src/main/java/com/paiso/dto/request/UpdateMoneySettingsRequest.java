package com.paiso.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record UpdateMoneySettingsRequest(
        @NotNull(message = "Enter your monthly income (0 is fine)")
        @DecimalMin(value = "0.00", message = "Income can't be negative")
        @DecimalMax(value = "10000000.00", message = "Income can be at most 1,00,00,000")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal monthlyIncome,

        // shortcut: INR only until transactions carry real multi-currency amounts.
        @NotNull(message = "Choose a currency")
        @Pattern(regexp = "INR", message = "Only INR is supported for now")
        String currency) {
}
