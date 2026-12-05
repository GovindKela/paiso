package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.GoalType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * A goal plus its computed plan. Plan fields are null when they don't apply:
 * monthsLeft/monthlyNeeded only for ACTIVE goals; monthlyPace/projectedFinish/onPace only once
 * money has been added after creation.
 */
public record GoalResponse(
        UUID id,
        String name,
        GoalType type,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal targetAmount,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal savedAmount,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal remainingAmount,
        LocalDate deadline,
        String note,
        Status status,
        Integer monthsLeft,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlyNeeded,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlyPace,
        LocalDate projectedFinish,
        /* true = current pace reaches the target by the deadline. */
        Boolean onPace,
        Instant createdAt,
        Instant completedAt) {

    public enum Status { ACTIVE, OVERDUE, COMPLETED }
}
