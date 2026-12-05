package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.TransactionCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Activity screen for a date range. Totals, breakdown and series always cover the whole range;
 * only {@code transactions} is paged and narrowed by the optional category filter.
 */
public record ActivityResponse(
        String currency,
        LocalDate from,
        LocalDate to,
        String timeZone,
        MoneyTotals totals,
        /* Money out per category, largest first. */
        List<CategoryAmount> spendingByCategory,
        SpendingSeries spendingOverTime,
        TransactionPage transactions) {

    public record CategoryAmount(
            TransactionCategory category,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount) {
    }

    public enum Granularity { DAY, WEEK, MONTH }

    public record SpendingSeries(Granularity granularity, List<Bucket> buckets) {
    }

    /** Money out between {@code start} and {@code end}, both inclusive. */
    public record Bucket(
            LocalDate start,
            LocalDate end,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount) {
    }

    /**
     * One page of the (optionally category-filtered) list. {@code dayTotals} covers every day in the
     * filtered list, not just this page, so a day split across pages still shows its full total.
     */
    public record TransactionPage(
            List<TransactionResponse> items,
            int page,
            int size,
            int totalItems,
            boolean hasMore,
            List<DayTotal> dayTotals) {
    }

    public record DayTotal(
            LocalDate date,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal spent,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal received) {
    }
}
