package com.paiso.service;

import com.paiso.MutableClock;
import com.paiso.dto.response.HomeResponse;
import com.paiso.dto.response.MoneyTotals;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.User;
import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.repository.UserRepository;
import org.junit.jupiter.api.Test;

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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class HomeServiceTest {

    private static final ZoneId KOLKATA = ZoneId.of("Asia/Kolkata");
    private static final UUID USER = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final UserRepository userRepository = mock(UserRepository.class);
    private final GoalService goalService = mock(GoalService.class);
    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-20T12:00:00Z"));
    private final TransactionFeed feed = new TransactionFeed(new DummyTransactionGenerator(), org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), new com.paiso.mapper.TransactionMapper());
    private final HomeService homeService = new HomeService(userRepository, feed, new BudgetService(feed), goalService, org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), org.mockito.Mockito.mock(com.paiso.repository.GoalRepository.class), new FixedExpenseService(org.mockito.Mockito.mock(com.paiso.repository.FixedExpenseRepository.class), org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), org.mockito.Mockito.mock(com.paiso.repository.UserRepository.class), clock), clock);

    @Test
    void moneyTotalsAddDebitsAndCreditsSeparately() {
        MoneyTotals totals = MoneyTotals.of(List.of(
                txn(TransactionDirection.DEBIT, "40.00"),
                txn(TransactionDirection.DEBIT, "318.50"),
                txn(TransactionDirection.CREDIT, "499.00")));

        assertThat(totals.spent()).isEqualByComparingTo("358.50");
        assertThat(totals.received()).isEqualByComparingTo("499.00");
    }

    @Test
    void homeListsOnlyTodayInUserZoneAndSafeToSpendUsesGoals() {
        User asha = new User("Asha Rao", "+919876543210", null, "hash");
        asha.updateMoneySettings(new BigDecimal("45000.00"), "INR");
        when(userRepository.findById(USER)).thenReturn(Optional.of(asha));
        when(goalService.monthlyGoalSavings(eq(USER), any())).thenReturn(new BigDecimal("13333.34"));

        HomeResponse home = homeService.getHome(USER, "Asia/Kolkata");

        LocalDate todayInKolkata = LocalDate.ofInstant(clock.instant(), KOLKATA);
        assertThat(home.fullName()).isEqualTo("Asha Rao");
        assertThat(home.transactions())
                .allMatch(t -> LocalDate.ofInstant(t.occurredAt(), KOLKATA).equals(todayInKolkata))
                .allMatch(t -> !t.occurredAt().isAfter(clock.instant()))
                .isSortedAccordingTo((a, b) -> b.occurredAt().compareTo(a.occurredAt()));
        assertThat(home.today()).isEqualTo(MoneyTotals.of(home.transactions()));
        // 20 Jan, 12 days left. Spendable = 45000 - 0 fixed - 13333.34 goals = 31666.66; daily = 31666.66 / 12
        assertThat(home.safeToSpend().month().limit()).isEqualByComparingTo("31666.66");
        assertThat(home.safeToSpend().day().limit()).isEqualByComparingTo("2638.88");
    }

    @Test
    void unknownUserIsInvalidSession() {
        UUID id = UUID.randomUUID();
        when(userRepository.findById(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> homeService.getHome(id, null)).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void invalidTimeZoneIsRejected() {
        when(userRepository.findById(USER)).thenReturn(Optional.of(new User("Asha", "+919876543210", null, "hash")));

        assertThatThrownBy(() -> homeService.getHome(USER, "Mars/Olympus")).isInstanceOf(InvalidRequestException.class);
    }

    private static TransactionResponse txn(TransactionDirection direction, String amount) {
        return new TransactionResponse(UUID.randomUUID(), "t", TransactionCategory.OTHER, PaymentMethod.UPI,
                direction, new BigDecimal(amount), Instant.EPOCH);
    }
}
