package com.paiso.repository;

import com.paiso.entity.ManualTransaction;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.entity.enums.TransactionSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Every lookup is scoped by user id. */
public interface ManualTransactionRepository extends JpaRepository<ManualTransaction, UUID> {

    /** [from, to) window, newest first, by review status (callers pass OK: only confirmed rows count). */
    List<ManualTransaction> findByUserIdAndReviewStatusAndOccurredAtGreaterThanEqualAndOccurredAtLessThanOrderByOccurredAtDesc(
            UUID userId, ReviewStatus reviewStatus, Instant from, Instant to);

    Optional<ManualTransaction> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserIdAndReviewStatus(UUID userId, ReviewStatus reviewStatus);

    /** This month's confirmed payments of fixed expenses, [from, to). */
    List<ManualTransaction> findByUserIdAndReviewStatusAndFixedExpenseIdIsNotNullAndOccurredAtGreaterThanEqualAndOccurredAtLessThan(
            UUID userId, ReviewStatus reviewStatus, Instant from, Instant to);

    boolean existsByUserIdAndExternalRef(UUID userId, String externalRef);

    /** Review list: rows in the given (pending) statuses, newest first. */
    List<ManualTransaction> findByUserIdAndReviewStatusInOrderByOccurredAtDesc(UUID userId, Collection<ReviewStatus> statuses);

    long countByUserIdAndReviewStatusIn(UUID userId, Collection<ReviewStatus> statuses);

    /** Candidates for "already entered by hand": same user, direction, amount, confirmed, within a time window. */
    List<ManualTransaction> findByUserIdAndSourceAndReviewStatusAndDirectionAndAmountAndOccurredAtBetween(
            UUID userId, TransactionSource source, ReviewStatus reviewStatus, TransactionDirection direction,
            java.math.BigDecimal amount, Instant from, Instant to);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("delete from ManualTransaction t where t.user.id = :userId and t.source = com.paiso.entity.enums.TransactionSource.SMS")
    int deleteAllSmsByUserId(@org.springframework.data.repository.query.Param("userId") UUID userId);
}
