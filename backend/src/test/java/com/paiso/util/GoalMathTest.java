package com.paiso.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class GoalMathTest {

    private static final LocalDate DEC_5 = LocalDate.of(2026, 12, 5);

    @Test
    void monthsLeftMatchesHowPeopleSayIt() {
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2026, 12, 31))).as("this month").isEqualTo(1);
        assertThat(GoalMath.monthsLeft(DEC_5, DEC_5)).as("today").isEqualTo(1);
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2027, 3, 5))).as("3 months").isEqualTo(3);
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2027, 4, 5))).as("4 months").isEqualTo(4);
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2027, 2, 5))).as("2 months across short Feb").isEqualTo(2);
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2027, 3, 20))).as("3.5 months").isEqualTo(4);
        assertThat(GoalMath.monthsLeft(DEC_5, LocalDate.of(2027, 12, 5))).as("1 year").isEqualTo(12);
    }

    @Test
    void monthlyNeededRoundsUpSoSavingNeverFallsShort() {
        assertThat(GoalMath.monthlyNeeded(new BigDecimal("40000.00"), 3)).isEqualByComparingTo("13333.34");
        assertThat(GoalMath.monthlyNeeded(new BigDecimal("10000.00"), 1)).isEqualByComparingTo("10000.00");
        assertThat(GoalMath.monthlyNeeded(BigDecimal.ZERO, 3)).isEqualByComparingTo("0");
    }

    @Test
    void paceAndProjection() {
        assertThat(GoalMath.monthlyPace(null, 2)).isNull();
        assertThat(GoalMath.monthlyPace(new BigDecimal("-50.00"), 2)).isNull();
        BigDecimal pace = GoalMath.monthlyPace(new BigDecimal("10000.00"), 2);
        assertThat(pace).isEqualByComparingTo("5000.00");

        // 15,000 left at 5,000/month = exactly 3 calendar months; 16,000 = 3.2 months = 3 months + 7 days.
        assertThat(GoalMath.projectedFinish(DEC_5, new BigDecimal("15000.00"), pace)).isEqualTo(LocalDate.of(2027, 3, 5));
        assertThat(GoalMath.projectedFinish(DEC_5, new BigDecimal("16000.00"), pace)).isEqualTo(LocalDate.of(2027, 3, 12));
        assertThat(GoalMath.projectedFinish(DEC_5, BigDecimal.ZERO, pace)).isEqualTo(DEC_5);
        assertThat(GoalMath.projectedFinish(DEC_5, BigDecimal.TEN, null)).isNull();
    }
}
