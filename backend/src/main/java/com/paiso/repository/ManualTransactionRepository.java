package com.paiso.repository;

import com.paiso.entity.ManualTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Every lookup is scoped by user id. */
public interface ManualTransactionRepository extends JpaRepository<ManualTransaction, UUID> {

    /** [from, to) window, newest first. */
    List<ManualTransaction> findByUserIdAndOccurredAtGreaterThanEqualAndOccurredAtLessThanOrderByOccurredAtDesc(
            UUID userId, Instant from, Instant to);

    Optional<ManualTransaction> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserId(UUID userId);

    /** This month's payments of fixed expenses, [from, to). */
    List<ManualTransaction> findByUserIdAndFixedExpenseIdIsNotNullAndOccurredAtGreaterThanEqualAndOccurredAtLessThan(
            UUID userId, Instant from, Instant to);
}
