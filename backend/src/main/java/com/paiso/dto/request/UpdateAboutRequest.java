package com.paiso.dto.request;

import com.paiso.entity.enums.AgeGroup;
import com.paiso.entity.enums.IncomeSource;
import com.paiso.entity.enums.Purpose;
import jakarta.validation.constraints.NotNull;

import java.util.Set;

/** "About you": sent whole by sign-up steps and the Profile page. Empty sets mean "not answered". */
public record UpdateAboutRequest(
        @NotNull(message = "Choose your age group")
        AgeGroup ageGroup,

        Set<Purpose> purposes,

        Set<IncomeSource> incomeSources) {
}
