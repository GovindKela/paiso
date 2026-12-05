package com.paiso.service;

import com.paiso.dto.request.FixedExpenseRequest;
import com.paiso.dto.response.FixedExpenseResponse;
import com.paiso.entity.FixedExpense;
import com.paiso.entity.ManualTransaction;
import com.paiso.entity.User;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.NotFoundException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.repository.FixedExpenseRepository;
import com.paiso.repository.ManualTransactionRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.TimeZones;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class FixedExpenseService {

    static final int MAX_FIXED_EXPENSES = 30;

    private final FixedExpenseRepository repository;
    private final ManualTransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public FixedExpenseService(FixedExpenseRepository repository, ManualTransactionRepository transactionRepository,
                               UserRepository userRepository, Clock clock) {
        this.repository = repository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<FixedExpenseResponse> list(UUID userId, String timeZone) {
        return thisMonth(userId, TimeZones.parseOrUtc(timeZone));
    }

    /** All fixed expenses with this month's paid status (in the user's time zone). */
    @Transactional(readOnly = true)
    public List<FixedExpenseResponse> thisMonth(UUID userId, ZoneId zone) {
        Instant now = clock.instant();
        YearMonth month = YearMonth.from(LocalDate.ofInstant(now, zone));
        Instant from = month.atDay(1).atStartOfDay(zone).toInstant();
        Instant to = month.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

        Map<UUID, BigDecimal> paid = new HashMap<>();
        for (ManualTransaction t : transactionRepository.findByUserIdAndReviewStatusAndFixedExpenseIdIsNotNullAndOccurredAtGreaterThanEqualAndOccurredAtLessThan(userId, ReviewStatus.OK, from, to)) {
            paid.merge(t.getFixedExpenseId(), t.getAmount(), BigDecimal::add);
        }
        return repository.findByUserIdOrderByCreatedAtAsc(userId).stream()
                .map(e -> toResponse(e, paid.get(e.getId()), month))
                .toList();
    }

    /** What this month sets aside: actual paid amounts where paid, planned amounts otherwise. */
    public static BigDecimal totalCounted(List<FixedExpenseResponse> expenses) {
        return expenses.stream().map(FixedExpenseResponse::countedAmount).reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
    }

    /** Planned monthly total (for averages across months). */
    public static BigDecimal totalPlanned(List<FixedExpenseResponse> expenses) {
        return expenses.stream().map(FixedExpenseResponse::amount).reduce(BigDecimal.ZERO.setScale(2), BigDecimal::add);
    }

    @Transactional
    public FixedExpenseResponse create(UUID userId, FixedExpenseRequest request, String timeZone) {
        User user = userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
        if (repository.countByUserId(userId) >= MAX_FIXED_EXPENSES) {
            throw new ResourceConflictException("FIXED_EXPENSE_LIMIT_REACHED", "You can add up to " + MAX_FIXED_EXPENSES + " fixed expenses.");
        }
        FixedExpense expense = new FixedExpense(user);
        apply(expense, request);
        repository.saveAndFlush(expense);
        return find(userId, expense.getId(), timeZone);
    }

    @Transactional
    public FixedExpenseResponse update(UUID userId, UUID id, FixedExpenseRequest request, String timeZone) {
        apply(findOwned(userId, id), request);
        repository.flush();
        return find(userId, id, timeZone);
    }

    /** Linked payments stay as transactions, just unlinked (ON DELETE SET NULL). */
    @Transactional
    public void delete(UUID userId, UUID id) {
        repository.delete(findOwned(userId, id));
    }

    private FixedExpenseResponse find(UUID userId, UUID id, String timeZone) {
        return thisMonth(userId, TimeZones.parseOrUtc(timeZone)).stream()
                .filter(e -> e.id().equals(id)).findFirst()
                .orElseThrow(() -> new NotFoundException("FIXED_EXPENSE_NOT_FOUND", "Fixed expense not found."));
    }

    private static void apply(FixedExpense expense, FixedExpenseRequest request) {
        expense.update(request.name().strip(), request.category(), request.amount().setScale(2, RoundingMode.UNNECESSARY), request.dueDay());
    }

    private FixedExpense findOwned(UUID userId, UUID id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new NotFoundException("FIXED_EXPENSE_NOT_FOUND", "Fixed expense not found."));
    }

    private static FixedExpenseResponse toResponse(FixedExpense e, BigDecimal paidAmount, YearMonth month) {
        boolean paid = paidAmount != null;
        return new FixedExpenseResponse(e.getId(), e.getName(), e.getCategory(), e.getAmount(), e.getDueDay(), e.dueDateIn(month),
                paid, paidAmount, paid ? paidAmount : e.getAmount());
    }
}
