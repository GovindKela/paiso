package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.SafeToSpendPeriod;

import java.math.BigDecimal;
import java.util.List;

/** Everything the home screen needs in one call. */
public record HomeResponse(
        String fullName,
        /* ISO 4217 code, e.g. "INR". */
        String currency,
        /* Null until the user sets a monthly income; the client then asks for it. */
        SafeToSpend safeToSpend,
        MoneyTotals today,
        List<TransactionResponse> transactions,
        List<FixedExpenseResponse> fixedExpenses,
        GettingStarted gettingStarted) {

    /**
     * All three views are sent so switching is instant; {@code preferredPeriod} is the one to show first.
     * Each is "left" ({@code amount}, negative = over budget) out of a scale ({@code limit}).
     */
    public record SafeToSpend(
            SafeToSpendPeriod preferredPeriod,
            Amounts month,
            Amounts week,
            Amounts day,
            Breakdown breakdown) {
    }

    public record Amounts(
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal limit) {
    }

    /** How this month's spendable amount was worked out: income - fixed - goals = spendable; spendable - spent = left. */
    public record Breakdown(
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal income,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal fixedExpenses,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal goalSavings,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal spendable,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal spent,
            int daysLeft) {
    }

    /** First-steps checklist for new users; the client hides it once everything is done. */
    public record GettingStarted(boolean addedTransaction, boolean createdGoal, boolean completedProfile) {
    }
}
