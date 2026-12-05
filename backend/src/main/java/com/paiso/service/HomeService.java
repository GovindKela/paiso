package com.paiso.service;

import com.paiso.entity.enums.ReviewStatus;
import com.paiso.dto.response.FixedExpenseResponse;
import com.paiso.dto.response.HomeResponse;
import com.paiso.dto.response.MoneyTotals;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.User;
import com.paiso.exception.InvalidTokenException;
import com.paiso.repository.GoalRepository;
import com.paiso.repository.ManualTransactionRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.TimeZones;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@Service
public class HomeService {

    private final UserRepository userRepository;
    private final TransactionFeed transactionFeed;
    private final BudgetService budgetService;
    private final GoalService goalService;
    private final ManualTransactionRepository manualTransactionRepository;
    private final GoalRepository goalRepository;
    private final FixedExpenseService fixedExpenseService;
    private final Clock clock;

    public HomeService(UserRepository userRepository, TransactionFeed transactionFeed, BudgetService budgetService,
                       GoalService goalService, ManualTransactionRepository manualTransactionRepository,
                       GoalRepository goalRepository, FixedExpenseService fixedExpenseService, Clock clock) {
        this.userRepository = userRepository;
        this.transactionFeed = transactionFeed;
        this.budgetService = budgetService;
        this.goalService = goalService;
        this.manualTransactionRepository = manualTransactionRepository;
        this.goalRepository = goalRepository;
        this.fixedExpenseService = fixedExpenseService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public HomeResponse getHome(UUID userId, String timeZone) {
        // A valid JWT for a user that no longer exists is treated as an invalid session.
        User user = userRepository.findById(userId).orElseThrow(InvalidTokenException::new);

        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);
        boolean samples = user.isSampleDataEnabled();
        List<TransactionResponse> transactions = transactionFeed.forDay(userId, samples, today, zone, now);

        List<FixedExpenseResponse> fixedExpenses = fixedExpenseService.thisMonth(userId, zone);

        // Without an income there's no budget to split; the client asks the user to set one.
        HomeResponse.SafeToSpend safeToSpend = user.getMonthlyIncome() == null ? null : BudgetService.safeToSpend(
                user.getSafeToSpendPeriod(),
                user.getMonthlyIncome(),
                FixedExpenseService.totalCounted(fixedExpenses),
                goalService.monthlyGoalSavings(userId, zone),
                budgetService.everydaySpentThisMonth(userId, samples, zone, now),
                today);

        return new HomeResponse(
                user.getFullName(),
                user.getCurrency(),
                safeToSpend,
                MoneyTotals.of(transactions),
                transactions,
                fixedExpenses,
                new HomeResponse.GettingStarted(
                        manualTransactionRepository.existsByUserIdAndReviewStatus(userId, ReviewStatus.OK),
                        goalRepository.existsByUserId(userId),
                        ProfileService.isProfileComplete(user)));
    }
}
