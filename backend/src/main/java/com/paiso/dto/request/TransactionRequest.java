package com.paiso.dto.request;

import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Create or edit a manual transaction. {@code occurredAt} is an exact instant (the client converts its local date/time). */
public record TransactionRequest(
        @NotBlank(message = "Enter what it was for")
        @Size(max = 60, message = "Title must be at most 60 characters")
        String title,

        @NotNull(message = "Choose money in or money out")
        TransactionDirection direction,

        @NotNull(message = "Enter an amount")
        @DecimalMin(value = "1.00", message = "Amount must be at least 1")
        @DecimalMax(value = "10000000.00", message = "Amount can be at most 1,00,00,000")
        @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
        BigDecimal amount,

        @NotNull(message = "Choose a category")
        TransactionCategory category,

        @NotNull(message = "Choose how it was paid")
        PaymentMethod paymentMethod,

        @NotNull(message = "Choose a date and time")
        Instant occurredAt,

        @Size(max = 200, message = "Note must be at most 200 characters")
        String note,

        /* Optional: this transaction pays one of the user's fixed expenses (money out only). */
        UUID fixedExpenseId) {
}
