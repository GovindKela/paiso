package com.paiso.service;

import com.paiso.MutableClock;
import com.paiso.dto.request.ContributionRequest;
import com.paiso.dto.request.CreateGoalRequest;
import com.paiso.dto.response.GoalResponse;
import com.paiso.dto.response.GoalResponse.Status;
import com.paiso.entity.Goal;
import com.paiso.entity.User;
import com.paiso.entity.enums.GoalType;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.NotFoundException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.repository.GoalContributionRepository;
import com.paiso.repository.GoalRepository;
import com.paiso.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GoalServiceTest {

    private static final String TZ = "Asia/Kolkata";
    private static final ZoneId ZONE = ZoneId.of(TZ);
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 5);

    private final GoalRepository goalRepository = mock(GoalRepository.class);
    private final GoalContributionRepository contributionRepository = mock(GoalContributionRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final MutableClock clock = new MutableClock(TODAY.atTime(12, 0).atZone(ZONE).toInstant());
    private final GoalService service = new GoalService(goalRepository, contributionRepository, userRepository,
            new BudgetService(new TransactionFeed(new DummyTransactionGenerator(), org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), new com.paiso.mapper.TransactionMapper())), new FixedExpenseService(org.mockito.Mockito.mock(com.paiso.repository.FixedExpenseRepository.class), org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), org.mockito.Mockito.mock(com.paiso.repository.UserRepository.class), clock), clock);

    private final UUID userId = UUID.randomUUID();
    private final User user = new User("Asha", "+919876543210", null, "hash");

    @BeforeEach
    void setUp() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(goalRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));
        when(contributionRepository.sumNetSavingsByGoalForUser(userId)).thenReturn(List.of());
    }

    @Test
    void planForSave40kIn3Months() {
        Goal goal = goal("40000.00", TODAY.plusMonths(3));

        GoalResponse plan = GoalService.plan(goal, null, TODAY, ZONE);

        assertThat(plan.status()).isEqualTo(Status.ACTIVE);
        assertThat(plan.monthsLeft()).isEqualTo(3);
        assertThat(plan.monthlyNeeded()).isEqualByComparingTo("13333.34");
        assertThat(plan.projectedFinish()).as("no money added yet").isNull();
        assertThat(plan.onPace()).isNull();
    }

    @Test
    void paceShowsWhetherTheGoalWillBeReachedInTime() {
        Goal goal = goal("30000.00", TODAY.plusMonths(4));
        goal.addToSaved(new BigDecimal("6000.00"));

        GoalResponse fastEnough = GoalService.plan(goal, new BigDecimal("6000.00"), TODAY, ZONE);
        assertThat(fastEnough.monthlyPace()).isEqualByComparingTo("6000.00");
        assertThat(fastEnough.onPace()).isTrue(); // 24k left at 6k/month = 4 months

        GoalResponse tooSlow = GoalService.plan(goal, new BigDecimal("1000.00"), TODAY, ZONE);
        assertThat(tooSlow.onPace()).isFalse();
    }

    @Test
    void pastDeadlineIsOverdueAndLeftOutOfMonthlyMath() {
        Goal goal = goal("10000.00", TODAY.minusDays(1));

        GoalResponse plan = GoalService.plan(goal, null, TODAY, ZONE);

        assertThat(plan.status()).isEqualTo(Status.OVERDUE);
        assertThat(plan.monthlyNeeded()).isNull();
        assertThat(plan.remainingAmount()).isEqualByComparingTo("10000.00");
    }

    @Test
    void reachingTargetCompletesAndWithdrawingReopens() {
        Goal goal = goal("1000.00", TODAY.plusMonths(1));
        when(goalRepository.findForUpdateByIdAndUserId(goal.getId(), userId)).thenReturn(Optional.of(goal));

        GoalResponse done = service.contribute(userId, goal.getId(), new ContributionRequest(ContributionRequest.Type.ADD, new BigDecimal("1000.00")), TZ);
        assertThat(done.status()).isEqualTo(Status.COMPLETED);
        assertThat(done.completedAt()).isNotNull();

        GoalResponse reopened = service.contribute(userId, goal.getId(), new ContributionRequest(ContributionRequest.Type.WITHDRAW, new BigDecimal("1.00")), TZ);
        assertThat(reopened.status()).isEqualTo(Status.ACTIVE);
        assertThat(reopened.savedAmount()).isEqualByComparingTo("999.00");
    }

    @Test
    void cannotOverfillOrOverdraw() {
        Goal goal = goal("1000.00", TODAY.plusMonths(1));
        goal.addToSaved(new BigDecimal("400.00"));
        when(goalRepository.findForUpdateByIdAndUserId(goal.getId(), userId)).thenReturn(Optional.of(goal));

        assertThatThrownBy(() -> service.contribute(userId, goal.getId(), new ContributionRequest(ContributionRequest.Type.ADD, new BigDecimal("600.01")), TZ))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("600.00");
        assertThatThrownBy(() -> service.contribute(userId, goal.getId(), new ContributionRequest(ContributionRequest.Type.WITHDRAW, new BigDecimal("400.01")), TZ))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("400.00");
        assertThat(goal.getSavedAmount()).isEqualByComparingTo("400.00");
    }

    @Test
    void someoneElsesGoalIsNotFound() {
        UUID goalId = UUID.randomUUID();
        when(goalRepository.findForUpdateByIdAndUserId(goalId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(userId, goalId)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void createValidatesDeadlineStartingAmountAndLimit() {
        assertThatThrownBy(() -> service.create(userId, request("1000.00", TODAY.minusDays(1), null), TZ))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("past");
        assertThatThrownBy(() -> service.create(userId, request("1000.00", TODAY.plusYears(10).plusDays(1), null), TZ))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("10 years");
        assertThatThrownBy(() -> service.create(userId, request("1000.00", TODAY.plusMonths(1), "1000.01"), TZ))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("Starting amount");

        when(goalRepository.countByUserIdAndCompletedAtIsNull(userId)).thenReturn(20L);
        assertThatThrownBy(() -> service.create(userId, request("1000.00", TODAY.plusMonths(1), null), TZ))
                .isInstanceOf(ResourceConflictException.class);
    }

    @Test
    void startingAmountCountsAsSavedButNotAsPace() {
        GoalResponse created = service.create(userId, request("30000.00", TODAY.plusMonths(4), "5000.00"), TZ);

        assertThat(created.savedAmount()).isEqualByComparingTo("5000.00");
        assertThat(created.remainingAmount()).isEqualByComparingTo("25000.00");
        assertThat(created.monthlyNeeded()).isEqualByComparingTo("6250.00");
        assertThat(created.monthlyPace()).isNull();
    }

    private Goal goal(String target, LocalDate deadline) {
        Goal goal = new Goal(user, "Trip", GoalType.TRIP, new BigDecimal(target), deadline, null);
        ReflectionTestUtils.setField(goal, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(goal, "createdAt", clock.instant());
        return goal;
    }

    private static CreateGoalRequest request(String target, LocalDate deadline, String starting) {
        return new CreateGoalRequest("Trip", GoalType.TRIP, new BigDecimal(target), deadline,
                starting == null ? null : new BigDecimal(starting), null);
    }

    @SuppressWarnings("unused")
    private Instant now() {
        return clock.instant();
    }
}
