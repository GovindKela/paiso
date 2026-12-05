package com.paiso.service;

import com.paiso.dto.request.TransactionRequest;
import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.exception.InvalidRequestException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TransactionServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-05T08:00:00Z");

    @Test
    void acceptsNowAndBackdatedUpToOneYear() {
        assertThatCode(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.DEBIT, NOW), NOW)).doesNotThrowAnyException();
        assertThatCode(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.DEBIT, NOW.minus(Duration.ofDays(365))), NOW)).doesNotThrowAnyException();
        assertThatCode(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.DEBIT, NOW.plus(Duration.ofMinutes(2))), NOW))
                .as("small client clock skew is fine").doesNotThrowAnyException();
    }

    @Test
    void rejectsFutureAndTooOld() {
        assertThatThrownBy(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.DEBIT, NOW.plus(Duration.ofHours(1))), NOW))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("future");
        assertThatThrownBy(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.DEBIT, NOW.minus(Duration.ofDays(367))), NOW))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("1 year");
    }

    @Test
    void categoryMustMatchDirection() {
        assertThatThrownBy(() -> TransactionService.validate(request(TransactionCategory.SALARY, TransactionDirection.DEBIT, NOW), NOW))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("coming in");
        assertThatThrownBy(() -> TransactionService.validate(request(TransactionCategory.FOOD, TransactionDirection.CREDIT, NOW), NOW))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("going out");
        assertThatCode(() -> TransactionService.validate(request(TransactionCategory.TRANSFER, TransactionDirection.CREDIT, NOW), NOW)).doesNotThrowAnyException();
        assertThatCode(() -> TransactionService.validate(request(TransactionCategory.TRANSFER, TransactionDirection.DEBIT, NOW), NOW)).doesNotThrowAnyException();
    }

    private static TransactionRequest request(TransactionCategory category, TransactionDirection direction, Instant at) {
        return new TransactionRequest("Test", direction, new BigDecimal("100.00"), category, PaymentMethod.UPI, at, null, null);
    }
}
