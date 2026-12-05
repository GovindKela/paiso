package com.paiso.repository;

import com.paiso.entity.GoalContribution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface GoalContributionRepository extends JpaRepository<GoalContribution, UUID> {

    interface GoalNetSaving {
        UUID getGoalId();

        BigDecimal getNetAmount();
    }

    /** Net money added after creation (deposits minus withdrawals, starting amount excluded) per goal, in one query. */
    @Query("""
            select c.goal.id as goalId, sum(c.amount) as netAmount
            from GoalContribution c
            where c.goal.user.id = :userId and c.kind <> com.paiso.entity.enums.ContributionKind.INITIAL
            group by c.goal.id
            """)
    List<GoalNetSaving> sumNetSavingsByGoalForUser(@Param("userId") UUID userId);
}
