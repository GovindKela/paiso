package com.paiso.service;

import com.paiso.MutableClock;
import com.paiso.dto.response.ActivityResponse;
import com.paiso.dto.response.ActivityResponse.Granularity;
import com.paiso.dto.response.MoneyTotals;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ActivityServiceTest {

    private static final String TZ = "Asia/Kolkata";
    private static final ZoneId ZONE = ZoneId.of(TZ);

    private final UserRepository userRepository = mock(UserRepository.class);
    // 2026-03-20 17:30 in Kolkata
    private final MutableClock clock = new MutableClock(Instant.parse("2026-03-20T12:00:00Z"));
    private final ActivityService service = new ActivityService(userRepository, new TransactionFeed(new DummyTransactionGenerator(), org.mockito.Mockito.mock(com.paiso.repository.ManualTransactionRepository.class), new com.paiso.mapper.TransactionMapper()), clock);
    private final UUID user = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        // An older account: it still gets generated sample transactions, which these tests rely on.
        com.paiso.entity.User account = new com.paiso.entity.User("Asha", "+919876543210", null, "hash");
        org.springframework.test.util.ReflectionTestUtils.setField(account, "sampleDataEnabled", true);
        when(userRepository.findById(user)).thenReturn(java.util.Optional.of(account));
    }

    @Test
    void defaultsToCurrentMonthUpToToday() {
        ActivityResponse activity = service.getActivity(user, null, null, TZ, null, 0, 50);

        assertThat(activity.from()).isEqualTo(LocalDate.of(2026, 3, 1));
        assertThat(activity.to()).isEqualTo(LocalDate.of(2026, 3, 20));
        assertThat(activity.spendingOverTime().granularity()).isEqualTo(Granularity.DAY);
        assertThat(activity.spendingOverTime().buckets()).hasSize(20);
    }

    @Test
    void chartsAndTotalsAgreeWithEachOther() {
        ActivityResponse activity = service.getActivity(user, null, null, TZ, null, 0, 100);

        BigDecimal byCategory = activity.spendingByCategory().stream()
                .map(ActivityResponse.CategoryAmount::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal overTime = activity.spendingOverTime().buckets().stream()
                .map(ActivityResponse.Bucket::amount).reduce(BigDecimal.ZERO, BigDecimal::add);

        assertThat(byCategory).isEqualByComparingTo(activity.totals().spent());
        assertThat(overTime).isEqualByComparingTo(activity.totals().spent());
        assertThat(activity.spendingByCategory()).isSortedAccordingTo((a, b) -> b.amount().compareTo(a.amount()));
    }

    @Test
    void categoryFilterNarrowsOnlyTheList() {
        ActivityResponse all = service.getActivity(user, null, null, TZ, null, 0, 100);
        ActivityResponse food = service.getActivity(user, null, null, TZ, TransactionCategory.FOOD, 0, 100);

        assertThat(food.transactions().items()).isNotEmpty().allMatch(t -> t.category() == TransactionCategory.FOOD);
        assertThat(food.totals()).isEqualTo(all.totals());
        assertThat(food.spendingByCategory()).isEqualTo(all.spendingByCategory());
    }

    @Test
    void pagesThroughTheListWithoutGapsOrOverlap() {
        ActivityResponse first = service.getActivity(user, null, null, TZ, null, 0, 10);
        ActivityResponse second = service.getActivity(user, null, null, TZ, null, 1, 10);

        assertThat(first.transactions().items()).hasSize(10);
        assertThat(first.transactions().hasMore()).isTrue();
        assertThat(second.transactions().items()).doesNotContainAnyElementsOf(first.transactions().items());
        assertThat(first.transactions().items().getLast().occurredAt())
                .isAfterOrEqualTo(second.transactions().items().getFirst().occurredAt());

        assertThat(first.transactions().dayTotals()).isEqualTo(second.transactions().dayTotals());
        assertThat(first.transactions().dayTotals().getFirst().date()).isEqualTo(LocalDate.of(2026, 3, 20));

        ActivityResponse beyond = service.getActivity(user, null, null, TZ, null, 999, 10);
        assertThat(beyond.transactions().items()).isEmpty();
        assertThat(beyond.transactions().hasMore()).isFalse();
    }

    @Test
    void picksWeeklyThenMonthlyBucketsForLongerRanges() {
        ActivityResponse quarter = service.getActivity(user, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 3, 20), TZ, null, 0, 1);
        assertThat(quarter.spendingOverTime().granularity()).isEqualTo(Granularity.WEEK);
        // 2026-01-01 is a Thursday: the first week is clipped to Thu-Sun.
        assertThat(quarter.spendingOverTime().buckets().getFirst().end()).isEqualTo(LocalDate.of(2026, 1, 4));
        assertThat(quarter.spendingOverTime().buckets().getLast().end()).isEqualTo(LocalDate.of(2026, 3, 20));

        ActivityResponse year = service.getActivity(user, LocalDate.of(2025, 3, 21), LocalDate.of(2026, 3, 20), TZ, null, 0, 1);
        assertThat(year.spendingOverTime().granularity()).isEqualTo(Granularity.MONTH);
        assertThat(year.spendingOverTime().buckets()).hasSize(13); // partial Mar 2025 ... partial Mar 2026
    }

    @Test
    void bucketSumsUseTheUsersDayBoundaries() {
        Instant lateNightUtcButNextDayInKolkata = Instant.parse("2026-03-01T20:00:00Z"); // 01:30 on 2 Mar in Kolkata
        List<TransactionResponse> debits = List.of(new TransactionResponse(UUID.randomUUID(), "t", TransactionCategory.FOOD,
                PaymentMethod.UPI, TransactionDirection.DEBIT, new BigDecimal("100.00"), lateNightUtcButNextDayInKolkata));

        var kolkata = ActivityService.spendingOverTime(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 2), debits, ZONE);
        var utc = ActivityService.spendingOverTime(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 2), debits, ZoneOffset.UTC);

        assertThat(kolkata.buckets().get(1).amount()).isEqualByComparingTo("100.00");
        assertThat(utc.buckets().get(0).amount()).isEqualByComparingTo("100.00");
    }

    @Test
    void rejectsBadRanges() {
        LocalDate today = LocalDate.of(2026, 3, 20);
        assertThatThrownBy(() -> ActivityService.validateRange(today, today.minusDays(1), today))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("on or before");
        assertThatThrownBy(() -> ActivityService.validateRange(today, today.plusDays(1), today))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("future");
        assertThatThrownBy(() -> ActivityService.validateRange(today.minusDays(366), today, today))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("1 year");
        ActivityService.validateRange(today.minusDays(365), today, today); // exactly 366 days is allowed
    }

    @Test
    void unknownUserIsInvalidSession() {
        UUID ghost = UUID.randomUUID();
        when(userRepository.findById(ghost)).thenReturn(java.util.Optional.empty());
        assertThatThrownBy(() -> service.getActivity(ghost, null, null, TZ, null, 0, 50))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void totalsMatchAllTransactionsInRange() {
        ActivityResponse activity = service.getActivity(user, null, null, TZ, null, 0, 100);
        assertThat(activity.transactions().hasMore()).isFalse();
        assertThat(activity.totals()).isEqualTo(MoneyTotals.of(activity.transactions().items()));
    }
}
