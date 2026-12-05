package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.util.List;

public record GoalsOverviewResponse(
        String currency,
        Summary summary,
        /* Active and overdue goals, nearest deadline first. */
        List<GoalResponse> goals,
        List<GoalResponse> completed) {

    /** Can the user afford all active goals? surplus = income - average monthly spending. */
    public record Summary(
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlyIncome,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal averageMonthlySpending,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlySurplus,
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlyGoalSavings,
            /* How much more per month the goals need than the surplus covers; zero when on track. */
            @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal shortfall,
            Status status) {

        public enum Status { ON_TRACK, AT_RISK, NO_GOALS }
    }
}
