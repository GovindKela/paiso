package com.paiso.service;

import com.paiso.dto.request.ContributionRequest;
import com.paiso.dto.request.CreateGoalRequest;
import com.paiso.dto.request.UpdateGoalRequest;
import com.paiso.dto.response.GoalResponse;
import com.paiso.dto.response.GoalResponse.Status;
import com.paiso.dto.response.GoalsOverviewResponse;
import com.paiso.entity.Goal;
import com.paiso.entity.GoalContribution;
import com.paiso.entity.User;
import com.paiso.entity.enums.ContributionKind;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.NotFoundException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.repository.GoalContributionRepository;
import com.paiso.repository.GoalRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.GoalMath;
import com.paiso.util.TimeZones;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class GoalService {

    static final int MAX_ACTIVE_GOALS = 20;
    static final int MAX_YEARS_AHEAD = 10;

    private final GoalRepository goalRepository;
    private final GoalContributionRepository contributionRepository;
    private final UserRepository userRepository;
    private final BudgetService budgetService;
    private final FixedExpenseService fixedExpenseService;
    private final Clock clock;

    public GoalService(GoalRepository goalRepository, GoalContributionRepository contributionRepository,
                       UserRepository userRepository, BudgetService budgetService, FixedExpenseService fixedExpenseService, Clock clock) {
        this.goalRepository = goalRepository;
        this.contributionRepository = contributionRepository;
        this.userRepository = userRepository;
        this.budgetService = budgetService;
        this.fixedExpenseService = fixedExpenseService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public GoalsOverviewResponse overview(UUID userId, String timeZone) {
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);

        List<GoalResponse> all = toResponses(userId, goalRepository.findByUserIdOrderByDeadlineAscCreatedAtAsc(userId), today, zone);
        List<GoalResponse> open = all.stream().filter(g -> g.status() != Status.COMPLETED).toList();
        List<GoalResponse> completed = all.stream().filter(g -> g.status() == Status.COMPLETED).toList();

        User user = userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
        BigDecimal income = user.getMonthlyIncome(); // null = not set yet; maths then treats it as 0
        BigDecimal averageSpending = budgetService.averageMonthlySpending(userId, user.isSampleDataEnabled(), zone, now);
        BigDecimal fixed = FixedExpenseService.totalPlanned(fixedExpenseService.thisMonth(userId, zone));
        // What can go to goals: income minus planned fixed costs minus usual everyday spending.
        BigDecimal surplus = (income == null ? BigDecimal.ZERO.setScale(2) : income).subtract(fixed).subtract(averageSpending);
        BigDecimal goalSavings = sumMonthlyNeeded(open);
        BigDecimal shortfall = goalSavings.subtract(surplus).max(BigDecimal.ZERO).setScale(2);
        GoalsOverviewResponse.Summary.Status status = open.stream().noneMatch(g -> g.status() == Status.ACTIVE)
                ? GoalsOverviewResponse.Summary.Status.NO_GOALS
                : shortfall.signum() > 0 ? GoalsOverviewResponse.Summary.Status.AT_RISK : GoalsOverviewResponse.Summary.Status.ON_TRACK;

        return new GoalsOverviewResponse(user.getCurrency(),
                new GoalsOverviewResponse.Summary(income, averageSpending, surplus, goalSavings, shortfall, status),
                open, completed);
    }

    /** What active goals need saved per month in total; feeds Home's safe-to-spend. */
    @Transactional(readOnly = true)
    public BigDecimal monthlyGoalSavings(UUID userId, ZoneId zone) {
        LocalDate today = LocalDate.ofInstant(clock.instant(), zone);
        return sumMonthlyNeeded(toResponses(userId, goalRepository.findByUserIdOrderByDeadlineAscCreatedAtAsc(userId), today, zone));
    }

    @Transactional
    public GoalResponse create(UUID userId, CreateGoalRequest request, String timeZone) {
        User user = userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);

        if (goalRepository.countByUserIdAndCompletedAtIsNull(userId) >= MAX_ACTIVE_GOALS) {
            throw new ResourceConflictException("GOAL_LIMIT_REACHED",
                    "You can have up to " + MAX_ACTIVE_GOALS + " active goals. Complete or delete one first.");
        }
        validateDeadline(request.deadline(), today);
        BigDecimal starting = request.startingAmount() == null ? BigDecimal.ZERO : request.startingAmount();
        if (starting.compareTo(request.targetAmount()) > 0) {
            throw new InvalidRequestException("INVALID_STARTING_AMOUNT", "Starting amount can't be more than the target.");
        }

        Goal goal = goalRepository.saveAndFlush(new Goal(user, request.name().strip(), request.type(),
                request.targetAmount(), request.deadline(), blankToNull(request.note())));
        if (starting.signum() > 0) {
            goal.addToSaved(starting);
            contributionRepository.save(new GoalContribution(goal, ContributionKind.INITIAL, starting, now));
        }
        goal.refreshCompletion(now);
        return toResponse(userId, goal, today, zone);
    }

    @Transactional
    public GoalResponse update(UUID userId, UUID goalId, UpdateGoalRequest request, String timeZone) {
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);
        Goal goal = findOwned(userId, goalId);

        // An overdue goal can still be renamed without forcing a new deadline; a changed deadline must be valid.
        if (!request.deadline().equals(goal.getDeadline())) {
            validateDeadline(request.deadline(), today);
        }
        goal.update(request.name().strip(), request.type(), request.targetAmount(), request.deadline(), blankToNull(request.note()));
        goal.refreshCompletion(now);
        return toResponse(userId, goal, today, zone);
    }

    @Transactional
    public void delete(UUID userId, UUID goalId) {
        goalRepository.delete(findOwned(userId, goalId)); // contributions go with it (ON DELETE CASCADE)
    }

    @Transactional
    public GoalResponse contribute(UUID userId, UUID goalId, ContributionRequest request, String timeZone) {
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);
        Goal goal = findOwned(userId, goalId);
        BigDecimal amount = request.amount();

        BigDecimal delta;
        ContributionKind kind;
        if (request.type() == ContributionRequest.Type.ADD) {
            BigDecimal remaining = goal.getTargetAmount().subtract(goal.getSavedAmount());
            if (remaining.signum() <= 0) {
                throw new InvalidRequestException("GOAL_ALREADY_REACHED", "This goal is already reached.");
            }
            if (amount.compareTo(remaining) > 0) {
                throw new InvalidRequestException("AMOUNT_EXCEEDS_REMAINING", "You only need " + remaining.toPlainString() + " more for this goal.");
            }
            delta = amount;
            kind = ContributionKind.DEPOSIT;
        } else {
            if (amount.compareTo(goal.getSavedAmount()) > 0) {
                throw new InvalidRequestException("INSUFFICIENT_GOAL_BALANCE", "You can withdraw at most " + goal.getSavedAmount().toPlainString() + ".");
            }
            delta = amount.negate();
            kind = ContributionKind.WITHDRAWAL;
        }

        goal.addToSaved(delta);
        contributionRepository.save(new GoalContribution(goal, kind, delta, now));
        goal.refreshCompletion(now);
        return toResponse(userId, goal, today, zone);
    }

    /** Locked for the rest of the transaction, so concurrent changes to one goal run one at a time. */
    private Goal findOwned(UUID userId, UUID goalId) {
        return goalRepository.findForUpdateByIdAndUserId(goalId, userId)
                .orElseThrow(() -> new NotFoundException("GOAL_NOT_FOUND", "Goal not found."));
    }

    static void validateDeadline(LocalDate deadline, LocalDate today) {
        if (deadline.isBefore(today)) {
            throw new InvalidRequestException("INVALID_DEADLINE", "Deadline can't be in the past.");
        }
        if (deadline.isAfter(today.plusYears(MAX_YEARS_AHEAD))) {
            throw new InvalidRequestException("INVALID_DEADLINE", "Deadline can be at most " + MAX_YEARS_AHEAD + " years away.");
        }
    }

    private GoalResponse toResponse(UUID userId, Goal goal, LocalDate today, ZoneId zone) {
        return toResponses(userId, List.of(goal), today, zone).getFirst();
    }

    private List<GoalResponse> toResponses(UUID userId, List<Goal> goals, LocalDate today, ZoneId zone) {
        Map<UUID, BigDecimal> netSaved = contributionRepository.sumNetSavingsByGoalForUser(userId).stream()
                .collect(Collectors.toMap(GoalContributionRepository.GoalNetSaving::getGoalId,
                        GoalContributionRepository.GoalNetSaving::getNetAmount));
        return goals.stream().map(g -> plan(g, netSaved.get(g.getId()), today, zone)).toList();
    }

    /** All plan math for one goal; package-private for unit tests. */
    static GoalResponse plan(Goal goal, BigDecimal netSavedSinceCreation, LocalDate today, ZoneId zone) {
        BigDecimal remaining = goal.getTargetAmount().subtract(goal.getSavedAmount()).max(BigDecimal.ZERO).setScale(2);
        Status status = goal.isCompleted() ? Status.COMPLETED
                : today.isAfter(goal.getDeadline()) ? Status.OVERDUE
                : Status.ACTIVE;

        Integer monthsLeft = null;
        BigDecimal monthlyNeeded = null;
        if (status == Status.ACTIVE) {
            monthsLeft = GoalMath.monthsLeft(today, goal.getDeadline());
            monthlyNeeded = GoalMath.monthlyNeeded(remaining, monthsLeft);
        }

        BigDecimal pace = null;
        LocalDate projected = null;
        Boolean onPace = null;
        if (status != Status.COMPLETED) {
            LocalDate created = goal.getCreatedAt() == null ? today : LocalDate.ofInstant(goal.getCreatedAt(), zone);
            pace = GoalMath.monthlyPace(netSavedSinceCreation, GoalMath.monthsSince(created, today));
            projected = pace == null ? null : GoalMath.projectedFinish(today, remaining, pace);
            onPace = projected == null ? null : !projected.isAfter(goal.getDeadline());
        }

        return new GoalResponse(goal.getId(), goal.getName(), goal.getType(), goal.getTargetAmount(), goal.getSavedAmount(),
                remaining, goal.getDeadline(), goal.getNote(), status, monthsLeft, monthlyNeeded, pace, projected, onPace,
                goal.getCreatedAt(), goal.getCompletedAt());
    }

    private static BigDecimal sumMonthlyNeeded(List<GoalResponse> goals) {
        return goals.stream()
                .filter(g -> g.status() == Status.ACTIVE) // overdue goals are left out of monthly math
                .map(GoalResponse::monthlyNeeded)
                .reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
