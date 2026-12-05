package com.paiso.service;

import com.paiso.dto.response.TransactionResponse;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class DummyTransactionGeneratorTest {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private final DummyTransactionGenerator generator = new DummyTransactionGenerator();
    private final UUID user = UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Test
    void sameUserAndDayGiveSameTransactions() {
        LocalDate day = LocalDate.of(2026, 3, 10);
        Instant later = Instant.parse("2027-01-01T00:00:00Z");

        assertThat(generator.forDay(user, day, ZONE, later)).isEqualTo(generator.forDay(user, day, ZONE, later));
    }

    @Test
    void neverReturnsFutureTransactionsAndStaysInsideTheDay() {
        LocalDate day = LocalDate.of(2026, 3, 1);
        Instant noon = day.atTime(12, 0).atZone(ZONE).toInstant();

        List<TransactionResponse> result = generator.forDay(user, day, ZONE, noon);

        assertThat(result).allMatch(t -> !t.occurredAt().isAfter(noon))
                .allMatch(t -> LocalDate.ofInstant(t.occurredAt(), ZONE).equals(day));
        assertThat(result).extracting(TransactionResponse::title).contains("Salary"); // 09:00 on the 1st
    }
}
