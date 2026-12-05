package com.paiso.service;

import com.paiso.dto.request.TransactionRequest;
import com.paiso.dto.response.TransactionResponse;
import com.paiso.entity.ManualTransaction;
import com.paiso.entity.User;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.NotFoundException;
import com.paiso.mapper.TransactionMapper;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.repository.FixedExpenseRepository;
import com.paiso.repository.ManualTransactionRepository;
import com.paiso.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** Create, edit and delete manual transactions. Sample transactions are generated and can't be changed. */
@Service
public class TransactionService {

    static final Duration MAX_BACKDATE = Duration.ofDays(366);
    /** Tolerates a client clock a little ahead of the server's. */
    static final Duration CLOCK_SKEW = Duration.ofMinutes(5);

    private final ManualTransactionRepository repository;
    private final UserRepository userRepository;
    private final FixedExpenseRepository fixedExpenseRepository;
    private final TransactionMapper mapper;
    private final Clock clock;

    public TransactionService(ManualTransactionRepository repository, UserRepository userRepository,
                              FixedExpenseRepository fixedExpenseRepository, TransactionMapper mapper, Clock clock) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.fixedExpenseRepository = fixedExpenseRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Transactional
    public TransactionResponse create(UUID userId, TransactionRequest request) {
        User user = userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
        ManualTransaction transaction = new ManualTransaction(user);
        apply(userId, transaction, request);
        return mapper.toResponse(repository.save(transaction));
    }

    @Transactional
    public TransactionResponse update(UUID userId, UUID transactionId, TransactionRequest request) {
        ManualTransaction transaction = findOwned(userId, transactionId);
        apply(userId, transaction, request);
        return mapper.toResponse(transaction);
    }

    @Transactional
    public void delete(UUID userId, UUID transactionId) {
        repository.delete(findOwned(userId, transactionId));
    }

    private void apply(UUID userId, ManualTransaction transaction, TransactionRequest request) {
        validate(request, clock.instant());
        if (request.fixedExpenseId() != null) {
            if (request.direction() != TransactionDirection.DEBIT) {
                throw new InvalidRequestException("FIXED_EXPENSE_NEEDS_MONEY_OUT", "Only money going out can pay a fixed expense.");
            }
            // Only the user's own fixed expenses can be linked; anything else is "not found".
            if (!fixedExpenseRepository.existsByIdAndUserId(request.fixedExpenseId(), userId)) {
                throw new NotFoundException("FIXED_EXPENSE_NOT_FOUND", "Fixed expense not found.");
            }
        }
        transaction.update(request.title().strip(), request.category(), request.paymentMethod(), request.direction(),
                request.amount().setScale(2, RoundingMode.UNNECESSARY), request.occurredAt(),
                request.note() == null || request.note().isBlank() ? null : request.note().strip(),
                request.fixedExpenseId());
    }

    static void validate(TransactionRequest request, Instant now) {
        if (request.occurredAt().isAfter(now.plus(CLOCK_SKEW))) {
            throw new InvalidRequestException("INVALID_DATE", "The date and time can't be in the future.");
        }
        if (request.occurredAt().isBefore(now.minus(MAX_BACKDATE))) {
            throw new InvalidRequestException("INVALID_DATE", "You can add transactions from up to 1 year ago.");
        }
        if (!request.category().allows(request.direction())) {
            throw new InvalidRequestException("CATEGORY_DIRECTION_MISMATCH",
                    request.category().isIncome() ? "That category is for money coming in." : "That category is for money going out.");
        }
    }

    /** Someone else's transaction is "not found", so ids reveal nothing. */
    private ManualTransaction findOwned(UUID userId, UUID transactionId) {
        return repository.findByIdAndUserId(transactionId, userId)
                .orElseThrow(() -> new NotFoundException("TRANSACTION_NOT_FOUND", "Transaction not found."));
    }
}
