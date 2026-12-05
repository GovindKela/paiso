package com.paiso.repository;

import com.paiso.entity.FixedExpense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Every lookup is scoped by user id. */
public interface FixedExpenseRepository extends JpaRepository<FixedExpense, UUID> {

    List<FixedExpense> findByUserIdOrderByCreatedAtAsc(UUID userId);

    Optional<FixedExpense> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);
}
