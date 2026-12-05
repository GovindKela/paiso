package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.AgeGroup;
import com.paiso.entity.enums.IncomeSource;
import com.paiso.entity.enums.Purpose;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record ProfileResponse(
        UUID id,
        String fullName,
        String phone,
        String email,
        /* Always false until email verification exists. */
        boolean emailVerified,
        /* Null until set. */
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal monthlyIncome,
        String currency,
        /* Null without a photo; changes when the photo changes. */
        Long photoVersion,
        AgeGroup ageGroup,
        Set<Purpose> purposes,
        Set<IncomeSource> incomeSources,
        /* Age group, purposes, income sources and income all answered. */
        boolean profileComplete,
        Instant memberSince) {
}
