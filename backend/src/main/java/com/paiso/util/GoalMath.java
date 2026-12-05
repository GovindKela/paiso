package com.paiso.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Pure goal arithmetic on calendar months: a started month counts as a whole one, so
 * "this month" is 1, "3 months from today" is 3, and 3 months plus a few days is 4.
 */
public final class GoalMath {

    private static final BigDecimal DAYS_PER_MONTH = new BigDecimal("30.4375");

    private GoalMath() {
    }

    /** Months available to save until the deadline; at least 1. */
    public static int monthsLeft(LocalDate today, LocalDate deadline) {
        return calendarMonthsCeil(today, deadline);
    }

    /** Months since creation (at least 1), used to turn total net savings into a monthly pace. */
    public static int monthsSince(LocalDate created, LocalDate today) {
        return calendarMonthsCeil(created, today);
    }

    /** Rounded up to the paisa, so saving this every month never falls short. */
    public static BigDecimal monthlyNeeded(BigDecimal remaining, int monthsLeft) {
        if (remaining.signum() <= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return remaining.divide(BigDecimal.valueOf(monthsLeft), 2, RoundingMode.CEILING);
    }

    /** @return the pace, or null when nothing (or a net negative) has been added */
    public static BigDecimal monthlyPace(BigDecimal netSavedSinceCreation, int monthsSince) {
        if (netSavedSinceCreation == null || netSavedSinceCreation.signum() <= 0) {
            return null;
        }
        return netSavedSinceCreation.divide(BigDecimal.valueOf(monthsSince), 2, RoundingMode.HALF_UP);
    }

    /** Day the target is reached if the pace holds; null without a positive pace. */
    public static LocalDate projectedFinish(LocalDate today, BigDecimal remaining, BigDecimal monthlyPace) {
        if (remaining.signum() <= 0) {
            return today;
        }
        if (monthlyPace == null || monthlyPace.signum() <= 0) {
            return null;
        }
        BigDecimal months = remaining.divide(monthlyPace, 6, RoundingMode.CEILING);
        BigDecimal whole = months.setScale(0, RoundingMode.FLOOR);
        // Whole months land on the same calendar day; any fraction is converted at an average month length.
        long extraDays = months.subtract(whole).multiply(DAYS_PER_MONTH).setScale(0, RoundingMode.CEILING).longValueExact();
        return today.plusMonths(whole.longValueExact()).plusDays(extraDays);
    }

    private static int calendarMonthsCeil(LocalDate from, LocalDate to) {
        long months = ChronoUnit.MONTHS.between(from, to);
        if (from.plusMonths(months).isBefore(to)) {
            months++; // a started month counts
        }
        return (int) Math.max(1, months);
    }
}
