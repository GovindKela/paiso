package com.paiso.service;

import com.paiso.dto.response.ActivityResponse;
import com.paiso.dto.response.ActivityResponse.Bucket;
import com.paiso.dto.response.ActivityResponse.CategoryAmount;
import com.paiso.dto.response.ActivityResponse.DayTotal;
import com.paiso.dto.response.ActivityResponse.Granularity;
import com.paiso.dto.response.ActivityResponse.SpendingSeries;
import com.paiso.dto.response.ActivityResponse.TransactionPage;
import com.paiso.dto.response.MoneyTotals;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.repository.UserRepository;
import com.paiso.util.TimeZones;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

@Service
public class ActivityService {

    static final int MAX_RANGE_DAYS = 366;
    /** Up to ~2 months one bar per day, up to ~6 months one per week, beyond that one per month. */
    static final int MAX_DAILY_BUCKET_DAYS = 62;
    static final int MAX_WEEKLY_BUCKET_DAYS = 186;

    private final UserRepository userRepository;
    private final TransactionFeed transactionFeed;
    private final Clock clock;

    public ActivityService(UserRepository userRepository, TransactionFeed transactionFeed, Clock clock) {
        this.userRepository = userRepository;
        this.transactionFeed = transactionFeed;
        this.clock = clock;
    }

    /**
     * @param from     first day (inclusive); defaults to the 1st of the current month
     * @param to       last day (inclusive); defaults to today
     * @param category optional filter for the transaction list only (charts always show every category)
     */
    @Transactional(readOnly = true)
    public ActivityResponse getActivity(UUID userId, LocalDate from, LocalDate to, String timeZone,
                                        TransactionCategory category, int page, int size) {
        boolean includeSamples = userRepository.findById(userId).orElseThrow(InvalidTokenException::new).isSampleDataEnabled();
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, zone);
        LocalDate start = from != null ? from : today.withDayOfMonth(1);
        LocalDate end = to != null ? to : today;
        validateRange(start, end, today);

        List<TransactionResponse> all = transactionFeed.between(userId, includeSamples, start, end, zone, now);
        List<TransactionResponse> debits = all.stream()
                .filter(t -> t.direction() == TransactionDirection.DEBIT)
                .toList();
        List<TransactionResponse> listed = category == null
                ? all
                : all.stream().filter(t -> t.category() == category).toList();

        return new ActivityResponse(
                "INR", // shortcut: hardcoded until accounts carry a currency
                start,
                end,
                zone.getId(),
                MoneyTotals.of(all),
                spendingByCategory(debits),
                spendingOverTime(start, end, debits, zone),
                page(listed, page, size, zone));
    }

    static void validateRange(LocalDate start, LocalDate end, LocalDate today) {
        if (start.isAfter(end)) {
            throw new InvalidRequestException("INVALID_DATE_RANGE", "Start date must be on or before the end date.");
        }
        if (end.isAfter(today)) {
            throw new InvalidRequestException("INVALID_DATE_RANGE", "End date can't be in the future.");
        }
        if (ChronoUnit.DAYS.between(start, end) + 1 > MAX_RANGE_DAYS) {
            throw new InvalidRequestException("INVALID_DATE_RANGE", "Date range can be at most 1 year.");
        }
    }

    private static List<CategoryAmount> spendingByCategory(List<TransactionResponse> debits) {
        Map<TransactionCategory, BigDecimal> totals = new EnumMap<>(TransactionCategory.class);
        debits.forEach(t -> totals.merge(t.category(), t.amount(), BigDecimal::add));
        return totals.entrySet().stream()
                .map(e -> new CategoryAmount(e.getKey(), e.getValue()))
                .sorted(Comparator.comparing(CategoryAmount::amount).reversed())
                .toList();
    }

    static SpendingSeries spendingOverTime(LocalDate start, LocalDate end, List<TransactionResponse> debits, ZoneId zone) {
        long days = ChronoUnit.DAYS.between(start, end) + 1;
        Granularity granularity = days <= MAX_DAILY_BUCKET_DAYS ? Granularity.DAY
                : days <= MAX_WEEKLY_BUCKET_DAYS ? Granularity.WEEK
                : Granularity.MONTH;

        TreeMap<LocalDate, BigDecimal> perDay = new TreeMap<>();
        debits.forEach(t -> perDay.merge(LocalDate.ofInstant(t.occurredAt(), zone), t.amount(), BigDecimal::add));

        List<Bucket> buckets = new ArrayList<>();
        for (LocalDate bucketStart = start; !bucketStart.isAfter(end); ) {
            LocalDate bucketEnd = switch (granularity) {
                case DAY -> bucketStart;
                case WEEK -> bucketStart.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY)); // weeks run Mon-Sun
                case MONTH -> bucketStart.with(TemporalAdjusters.lastDayOfMonth());
            };
            if (bucketEnd.isAfter(end)) {
                bucketEnd = end;
            }
            BigDecimal amount = perDay.subMap(bucketStart, true, bucketEnd, true).values().stream()
                    .reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
            buckets.add(new Bucket(bucketStart, bucketEnd, amount));
            bucketStart = bucketEnd.plusDays(1);
        }
        return new SpendingSeries(granularity, buckets);
    }

    private static TransactionPage page(List<TransactionResponse> items, int page, int size, ZoneId zone) {
        int from = (int) Math.min((long) page * size, items.size());
        int to = Math.min(from + size, items.size());
        return new TransactionPage(items.subList(from, to), page, size, items.size(), to < items.size(), dayTotals(items, zone));
    }

    /** Newest day first, matching the list order. */
    private static List<DayTotal> dayTotals(List<TransactionResponse> items, ZoneId zone) {
        Map<LocalDate, List<TransactionResponse>> byDay = new TreeMap<>(Comparator.reverseOrder());
        items.forEach(t -> byDay.computeIfAbsent(LocalDate.ofInstant(t.occurredAt(), zone), d -> new ArrayList<>()).add(t));
        return byDay.entrySet().stream()
                .map(e -> {
                    MoneyTotals totals = MoneyTotals.of(e.getValue());
                    return new DayTotal(e.getKey(), totals.spent(), totals.received());
                })
                .toList();
    }
}
