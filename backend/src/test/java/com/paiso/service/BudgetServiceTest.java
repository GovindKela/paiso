package com.paiso.service;

import com.paiso.dto.response.HomeResponse;
import com.paiso.entity.enums.SafeToSpendPeriod;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class BudgetServiceTest {

    private static final LocalDate DEC_5 = LocalDate.of(2026, 12, 5); // 27 days left, today included

    @Test
    void fixedExpensesAndGoalsAreSetAsideBeforeSafeToSpend() {
        HomeResponse.SafeToSpend safe = BudgetService.safeToSpend(SafeToSpendPeriod.MONTH,
                money("45000"), money("15000"), money("5000"), money("2000"), DEC_5);

        // spendable = 45000 - 15000 - 5000 = 25000; left = 25000 - 2000 = 23000
        assertThat(safe.breakdown().spendable()).isEqualByComparingTo("25000.00");
        assertThat(safe.month().amount()).isEqualByComparingTo("23000.00");
        assertThat(safe.month().limit()).isEqualByComparingTo("25000.00");
        // daily = 23000 / 27 = 851.85; weekly = 23000 x 7 / 27 = 5962.96
        assertThat(safe.day().amount()).isEqualByComparingTo("851.85");
        assertThat(safe.day().limit()).isEqualByComparingTo("925.92");
        assertThat(safe.week().amount()).isEqualByComparingTo("5962.96");
        assertThat(safe.week().limit()).isEqualByComparingTo("6481.48");
        assertThat(safe.breakdown().daysLeft()).isEqualTo(27);
    }

    @Test
    void lastDayOfMonthWeekAndDayEqualWhatIsLeft() {
        HomeResponse.SafeToSpend safe = BudgetService.safeToSpend(SafeToSpendPeriod.WEEK,
                money("45000"), money("0"), money("40000"), money("8000"), LocalDate.of(2026, 12, 31));

        assertThat(safe.month().amount()).isEqualByComparingTo("-3000.00"); // over budget
        assertThat(safe.week().amount()).isEqualByComparingTo(safe.month().amount());
        assertThat(safe.day().amount()).isEqualByComparingTo(safe.month().amount());
        assertThat(safe.preferredPeriod()).isEqualTo(SafeToSpendPeriod.WEEK);
    }

    @Test
    void commitmentsAboveIncomeGiveZeroScaleAndNegativeLeft() {
        HomeResponse.SafeToSpend safe = BudgetService.safeToSpend(SafeToSpendPeriod.MONTH,
                money("20000"), money("18000"), money("5000"), money("0"), DEC_5);

        assertThat(safe.month().limit()).isEqualByComparingTo("0");
        assertThat(safe.month().amount()).isNegative();
    }

    @Test
    void withNothingSpentEveryViewIsFull() {
        HomeResponse.SafeToSpend safe = BudgetService.safeToSpend(SafeToSpendPeriod.DAY,
                money("1500"), money("0"), money("0"), money("0"), DEC_5);

        assertThat(safe.month().amount()).isEqualByComparingTo(safe.month().limit());
        assertThat(safe.week().amount()).isEqualByComparingTo(safe.week().limit());
        assertThat(safe.day().amount()).isEqualByComparingTo(safe.day().limit());
        assertThat(safe.day().limit()).isEqualByComparingTo("55.55");
    }

    @Test
    void averageSpendingStaysWellUnderTheDummyIncome() {
        BudgetService budget = new BudgetService(new TransactionFeed(new DummyTransactionGenerator(),
                org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), new com.paiso.mapper.TransactionMapper()));
        BigDecimal average = budget.averageMonthlySpending(
                UUID.fromString("00000000-0000-0000-0000-000000000001"), true, ZoneId.of("Asia/Kolkata"), Instant.parse("2026-12-05T08:00:00Z"));

        assertThat(average).isBetween(new BigDecimal("15000"), new BigDecimal("40000"));
    }

    private static BigDecimal money(String value) {
        return new BigDecimal(value).setScale(2);
    }
}
