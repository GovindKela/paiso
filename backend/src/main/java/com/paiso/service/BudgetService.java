package com.paiso.service;

import com.paiso.dto.response.HomeResponse;
import com.paiso.dto.response.MoneyTotals;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.enums.SafeToSpendPeriod;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

/** Income, spending and "safe to spend" figures shared by Home and Goals. */
@Service
public class BudgetService {

    static final int AVERAGE_OVER_MONTHS = 3;
    private static final int DAYS_PER_WEEK = 7;

    private final TransactionFeed transactionFeed;

    public BudgetService(TransactionFeed transactionFeed) {
        this.transactionFeed = transactionFeed;
    }

    /**
     * Average everyday spending over the last 3 full calendar months (the current month is incomplete).
     * Payments of fixed expenses are left out: those are planned separately.
     */
    public BigDecimal averageMonthlySpending(UUID userId, boolean includeSamples, ZoneId zone, Instant now) {
        YearMonth current = YearMonth.from(LocalDate.ofInstant(now, zone));
        LocalDate start = current.minusMonths(AVERAGE_OVER_MONTHS).atDay(1);
        LocalDate end = current.atDay(1).minusDays(1);
        BigDecimal total = everydaySpentBetween(userId, includeSamples, start, end, zone, now);
        return total.divide(BigDecimal.valueOf(AVERAGE_OVER_MONTHS), 2, RoundingMode.HALF_UP);
    }

    /** Everyday money out from the 1st of this month up to now (fixed-expense payments excluded). */
    public BigDecimal everydaySpentThisMonth(UUID userId, boolean includeSamples, ZoneId zone, Instant now) {
        LocalDate today = LocalDate.ofInstant(now, zone);
        return everydaySpentBetween(userId, includeSamples, today.withDayOfMonth(1), today, zone, now);
    }

    /**
     * spendable = income - fixed expenses - goal savings  (this month's budget; the meter's full scale)
     * left      = spendable - everyday spending so far    (Monthly figure; negative = over budget)
     * daily     = left / days left (today included)
     * weekly    = left x min(7, days left) / days left    (= daily x 7, never more than what's left)
     * The scale for each view uses the same split of spendable, so all three meters show the same fill.
     */
    public static HomeResponse.SafeToSpend safeToSpend(SafeToSpendPeriod preferred, BigDecimal income, BigDecimal fixedExpenses,
                                                       BigDecimal goalSavings, BigDecimal everydaySpent, LocalDate today) {
        int daysLeft = today.lengthOfMonth() - today.getDayOfMonth() + 1;
        int weekDays = Math.min(DAYS_PER_WEEK, daysLeft);

        BigDecimal spendable = income.subtract(fixedExpenses).subtract(goalSavings);
        BigDecimal scale = spendable.max(BigDecimal.ZERO).setScale(2, RoundingMode.DOWN);
        BigDecimal left = spendable.subtract(everydaySpent).setScale(2, RoundingMode.DOWN);

        return new HomeResponse.SafeToSpend(
                preferred,
                new HomeResponse.Amounts(left, scale),
                new HomeResponse.Amounts(share(left, weekDays, daysLeft), share(scale, weekDays, daysLeft)),
                new HomeResponse.Amounts(share(left, 1, daysLeft), share(scale, 1, daysLeft)),
                new HomeResponse.Breakdown(income, fixedExpenses, goalSavings, spendable.setScale(2, RoundingMode.DOWN), everydaySpent, daysLeft));
    }

    /** value x days / daysLeft, rounded toward zero so a share is never overstated. */
    private static BigDecimal share(BigDecimal value, int days, int daysLeft) {
        return value.multiply(BigDecimal.valueOf(days)).divide(BigDecimal.valueOf(daysLeft), 2, RoundingMode.DOWN);
    }

    private BigDecimal everydaySpentBetween(UUID userId, boolean includeSamples, LocalDate start, LocalDate end, ZoneId zone, Instant now) {
        List<TransactionResponse> everyday = transactionFeed.between(userId, includeSamples, start, end, zone, now).stream()
                .filter(t -> t.fixedExpenseId() == null)
                .toList();
        return MoneyTotals.of(everyday).spent();
    }
}
