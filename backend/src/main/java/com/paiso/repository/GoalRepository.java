package com.paiso.repository;

import com.paiso.entity.Goal;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Every lookup is scoped by user id, so one user can never read or change another user's goal. */
public interface GoalRepository extends JpaRepository<Goal, UUID> {

    List<Goal> findByUserIdOrderByDeadlineAscCreatedAtAsc(UUID userId);

    /** Row-locks the goal so concurrent deposits/withdrawals can't overdraw it. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Goal> findForUpdateByIdAndUserId(UUID id, UUID userId);

    long countByUserIdAndCompletedAtIsNull(UUID userId);

    boolean existsByUserId(UUID userId);
}
