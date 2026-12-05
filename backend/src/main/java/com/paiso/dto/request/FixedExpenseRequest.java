package com.paiso.dto.request;

import com.paiso.entity.enums.FixedExpenseCategory;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record FixedExpenseRequest(
        @NotBlank(message = "Give it a name, like Rent")
        @Size(max = 60, message = "Name must be at most 60 characters")
        String name,

        @NotNull(message = "Choose a category")
        FixedExpenseCategory category,

        @NotNull(message = "Enter the monthly amount")
        @DecimalMin(value = "1.00", message = "Amount must be at least 1")
        @DecimalMax(value = "10000000.00", message = "Amount can be at most 1,00,00,000")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal amount,

        @Min(value = 1, message = "Due day must be between 1 and 31")
        @Max(value = 31, message = "Due day must be between 1 and 31")
        Integer dueDay) {
}
