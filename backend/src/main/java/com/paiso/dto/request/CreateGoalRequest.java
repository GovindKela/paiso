package com.paiso.dto.request;

import com.paiso.entity.enums.GoalType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateGoalRequest(
        @NotBlank(message = "Give your goal a name")
        @Size(max = 60, message = "Name must be at most 60 characters")
        String name,

        @NotNull(message = "Choose a goal type")
        GoalType type,

        @NotNull(message = "Enter a target amount")
        @DecimalMin(value = "100.00", message = "Target must be at least 100")
        @DecimalMax(value = "10000000.00", message = "Target can be at most 1,00,00,000")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal targetAmount,

        @NotNull(message = "Choose a deadline")
        LocalDate deadline,

        @DecimalMin(value = "0.00", message = "Starting amount can't be negative")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal startingAmount,

        @Size(max = 200, message = "Note must be at most 200 characters")
        String note) {
}
