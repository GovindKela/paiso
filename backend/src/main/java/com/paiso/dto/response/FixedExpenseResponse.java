package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.FixedExpenseCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A fixed expense with this month's status. {@code countedAmount} is what this month's Safe to spend
 * sets aside: the actual paid amount once a linked payment exists, otherwise the planned amount.
 */
public record FixedExpenseResponse(
        UUID id,
        String name,
        FixedExpenseCategory category,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount,
        Integer dueDay,
        /* Null without a due day. */
        LocalDate dueDate,
        boolean paidThisMonth,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal paidAmount,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal countedAmount) {
}
