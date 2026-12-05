package com.paiso.dto.request;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/** {@code importFrom} is required when enabling; up to 1 year back. */
public record SmsImportSettingsRequest(
        @NotNull(message = "Choose on or off") Boolean enabled,
        LocalDate importFrom) {
}
