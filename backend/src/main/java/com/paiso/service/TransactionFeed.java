package com.paiso.service;

import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.mapper.TransactionMapper;
import com.paiso.repository.ManualTransactionRepository;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * The single source of a user's transactions for every screen (Home, Activity, budgets): the
 * user's manual entries merged with generated sample data, newest first.
 * shortcut: remove the sample half here (one place) once real data input replaces it.
 */
@Component
public class TransactionFeed {

    private final DummyTransactionGenerator sampleGenerator;
    private final ManualTransactionRepository manualRepository;
    private final TransactionMapper mapper;

    public TransactionFeed(DummyTransactionGenerator sampleGenerator, ManualTransactionRepository manualRepository,
                           TransactionMapper mapper) {
        this.sampleGenerator = sampleGenerator;
        this.manualRepository = manualRepository;
        this.mapper = mapper;
    }

    /**
     * Transactions from the start of {@code first} to the end of {@code last} (inclusive) in {@code zone}, up to {@code now}.
     * @param includeSamples the account's sample-data flag (only older accounts have samples)
     */
    public List<TransactionResponse> between(UUID userId, boolean includeSamples, LocalDate first, LocalDate last, ZoneId zone, Instant now) {
        Instant from = first.atStartOfDay(zone).toInstant();
        Instant to = last.plusDays(1).atStartOfDay(zone).toInstant();

        Stream<TransactionResponse> samples = !includeSamples ? Stream.empty() : first.datesUntil(last.plusDays(1))
                .flatMap(day -> sampleGenerator.forDay(userId, day, zone, now).stream());
        Stream<TransactionResponse> manual = manualRepository
                .findByUserIdAndReviewStatusAndOccurredAtGreaterThanEqualAndOccurredAtLessThanOrderByOccurredAtDesc(userId, ReviewStatus.OK, from, to)
                .stream()
                .map(mapper::toResponse);

        return Stream.concat(samples, manual)
                .sorted(Comparator.comparing(TransactionResponse::occurredAt).reversed())
                .toList();
    }

    public List<TransactionResponse> forDay(UUID userId, boolean includeSamples, LocalDate day, ZoneId zone, Instant now) {
        return between(userId, includeSamples, day, day, zone, now);
    }
}
