package com.paiso.service;

import com.paiso.dto.request.SmsImportRequest;
import com.paiso.dto.request.SmsImportSettingsRequest;
import com.paiso.dto.response.SmsImportResponses;
import com.paiso.entity.ManualTransaction;
import com.paiso.entity.User;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionSource;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.NotFoundException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.mapper.TransactionMapper;
import com.paiso.repository.ManualTransactionRepository;
import com.paiso.repository.MerchantCategoryRuleRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.MerchantCategorizer;
import com.paiso.util.TimeZones;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Bank-SMS import, server side. The phone parses SMS and uploads extracted fields; this stores them
 * idempotently, picks a category, and holds back anything uncertain or that looks like a duplicate of a
 * manual entry, so only confirmed transactions affect totals.
 */
@Service
public class SmsImportService {

    private static final Logger log = LoggerFactory.getLogger(SmsImportService.class);
    static final int MAX_HISTORY_DAYS = 366;
    /** A manual entry within this window, same amount and direction, may be the same payment. */
    static final Duration DUPLICATE_WINDOW = Duration.ofHours(2);
    private static final Duration CLOCK_SKEW = Duration.ofMinutes(5);
    /** Waiting for the user's decision (shown in the review list and counted in pendingReview). */
    private static final Set<ReviewStatus> PENDING = EnumSet.of(ReviewStatus.NEEDS_REVIEW, ReviewStatus.POSSIBLE_DUPLICATE);

    private final UserRepository userRepository;
    private final ManualTransactionRepository transactionRepository;
    private final MerchantCategoryRuleRepository ruleRepository;
    private final TransactionMapper mapper;
    private final Clock clock;

    public SmsImportService(UserRepository userRepository, ManualTransactionRepository transactionRepository,
                            MerchantCategoryRuleRepository ruleRepository, TransactionMapper mapper, Clock clock) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.ruleRepository = ruleRepository;
        this.mapper = mapper;
        this.clock = clock;
    }

    // ---------- settings ----------

    @Transactional(readOnly = true)
    public SmsImportResponses.Settings settings(UUID userId) {
        return toSettings(findUser(userId));
    }

    @Transactional
    public SmsImportResponses.Settings updateSettings(UUID userId, SmsImportSettingsRequest request, String timeZone) {
        User user = findUser(userId);
        if (request.enabled()) {
            LocalDate today = LocalDate.ofInstant(clock.instant(), TimeZones.parseOrUtc(timeZone));
            LocalDate from = request.importFrom();
            if (from == null) {
                throw new InvalidRequestException("IMPORT_FROM_REQUIRED", "Choose the date to import from.");
            }
            if (from.isAfter(today)) {
                throw new InvalidRequestException("INVALID_IMPORT_FROM", "The start date can't be in the future.");
            }
            if (from.isBefore(today.minusDays(MAX_HISTORY_DAYS - 1))) {
                throw new InvalidRequestException("INVALID_IMPORT_FROM", "You can import up to 1 year back.");
            }
            user.updateSmsImport(true, from);
        } else {
            user.updateSmsImport(false, user.getSmsImportFrom());
        }
        log.info("SMS import {} for user id={}", request.enabled() ? "enabled" : "disabled", userId);
        return toSettings(user);
    }

    /** Removes every SMS-imported transaction (manual ones stay). Import settings are left as they are. */
    @Transactional
    public int deleteImportedData(UUID userId) {
        findUser(userId);
        int deleted = transactionRepository.deleteAllSmsByUserId(userId);
        log.info("Deleted {} SMS-imported transactions for user id={}", deleted, userId);
        return deleted;
    }

    // ---------- import ----------

    @Transactional
    public SmsImportResponses.ImportResult importBatch(UUID userId, SmsImportRequest request, String timeZone) {
        User user = findUser(userId);
        if (!user.isSmsImportEnabled()) {
            // Consent check: nothing is accepted unless the user switched import on.
            throw new ResourceConflictException("SMS_IMPORT_DISABLED", "Turn on SMS import first.");
        }
        ZoneId zone = TimeZones.parseOrUtc(timeZone);
        Instant now = clock.instant();
        Instant earliest = user.getSmsImportFrom().atStartOfDay(zone).toInstant();
        Instant oldestAllowed = now.minus(Duration.ofDays(MAX_HISTORY_DAYS));
        if (earliest.isBefore(oldestAllowed)) {
            earliest = oldestAllowed;
        }

        int imported = 0, alreadyImported = 0, outOfRange = 0, needsReview = 0, duplicates = 0;
        Set<String> seenInBatch = new HashSet<>();
        for (SmsImportRequest.Item item : request.items()) {
            if (!seenInBatch.add(item.externalRef()) || transactionRepository.existsByUserIdAndExternalRef(userId, item.externalRef())) {
                alreadyImported++;
                continue;
            }
            if (item.occurredAt().isBefore(earliest) || item.occurredAt().isAfter(now.plus(CLOCK_SKEW))) {
                outOfRange++;
                continue;
            }

            String merchantKey = MerchantCategorizer.normalize(item.merchant());
            ManualTransaction t = ManualTransaction.fromSms(user, item.externalRef(), blankToNull(item.bank()),
                    item.accountLast4(), merchantKey.isEmpty() ? null : merchantKey);
            t.update(item.merchant().strip(), categoryFor(userId, merchantKey, item), item.paymentMethod(), item.direction(),
                    item.amount().setScale(2, RoundingMode.UNNECESSARY), item.occurredAt(), null, null);

            if (!item.confident()) {
                t.markReview(ReviewStatus.NEEDS_REVIEW, null);
                needsReview++;
            } else {
                UUID duplicateOf = findManualDuplicate(userId, item);
                if (duplicateOf != null) {
                    t.markReview(ReviewStatus.POSSIBLE_DUPLICATE, duplicateOf);
                    duplicates++;
                }
            }
            transactionRepository.save(t);
            imported++;
        }
        user.markSmsSynced(now);
        log.info("SMS import for user id={}: imported={}, already={}, outOfRange={}, review={}, duplicates={}",
                userId, imported, alreadyImported, outOfRange, needsReview, duplicates);
        return new SmsImportResponses.ImportResult(imported, alreadyImported, outOfRange, needsReview, duplicates);
    }

    /** The user's learned rule for this merchant wins; otherwise the built-in keyword suggestion. */
    private TransactionCategory categoryFor(UUID userId, String merchantKey, SmsImportRequest.Item item) {
        if (!merchantKey.isEmpty()) {
            var rule = ruleRepository.findByUserIdAndMerchantKey(userId, merchantKey);
            if (rule.isPresent() && rule.get().getCategory().allows(item.direction())) {
                return rule.get().getCategory();
            }
        }
        return MerchantCategorizer.suggest(merchantKey, item.direction());
    }

    private UUID findManualDuplicate(UUID userId, SmsImportRequest.Item item) {
        return transactionRepository.findByUserIdAndSourceAndReviewStatusAndDirectionAndAmountAndOccurredAtBetween(
                        userId, TransactionSource.MANUAL, ReviewStatus.OK, item.direction(),
                        item.amount().setScale(2, RoundingMode.UNNECESSARY),
                        item.occurredAt().minus(DUPLICATE_WINDOW), item.occurredAt().plus(DUPLICATE_WINDOW))
                .stream().findFirst().map(ManualTransaction::getId).orElse(null);
    }

    // ---------- review ----------

    @Transactional(readOnly = true)
    public List<SmsImportResponses.ReviewItem> reviewList(UUID userId) {
        return transactionRepository.findByUserIdAndReviewStatusInOrderByOccurredAtDesc(userId, PENDING).stream()
                .map(t -> new SmsImportResponses.ReviewItem(mapper.toResponse(t),
                        t.getDuplicateOfId() == null ? null : transactionRepository.findByIdAndUserId(t.getDuplicateOfId(), userId)
                                .map(mapper::toResponse).orElse(null)))
                .toList();
    }

    /** "Looks right" / "Keep both": the transaction starts counting. */
    @Transactional
    public void confirm(UUID userId, UUID transactionId) {
        findPending(userId, transactionId).markReview(ReviewStatus.OK, null);
    }

    /** "Not a transaction": hidden from now on; kept as DISMISSED so the same SMS is never imported again. */
    @Transactional
    public void discard(UUID userId, UUID transactionId) {
        findPending(userId, transactionId).markReview(ReviewStatus.DISMISSED, null);
    }

    /** "Same as my entry": keeps the user's manual entry; the SMS copy is DISMISSED (hidden, never re-imported). */
    @Transactional
    public void mergeIntoManual(UUID userId, UUID transactionId) {
        ManualTransaction t = findPending(userId, transactionId);
        if (t.getReviewStatus() != ReviewStatus.POSSIBLE_DUPLICATE) {
            throw new InvalidRequestException("NOT_A_DUPLICATE", "Only a possible duplicate can be merged.");
        }
        t.markReview(ReviewStatus.DISMISSED, null);
    }

    private ManualTransaction findPending(UUID userId, UUID transactionId) {
        return transactionRepository.findByIdAndUserId(transactionId, userId)
                .filter(t -> PENDING.contains(t.getReviewStatus()))
                .orElseThrow(() -> new NotFoundException("REVIEW_ITEM_NOT_FOUND", "Nothing to review with that id."));
    }

    private SmsImportResponses.Settings toSettings(User user) {
        return new SmsImportResponses.Settings(user.isSmsImportEnabled(), user.getSmsImportFrom(), user.getSmsLastSyncedAt(),
                transactionRepository.countByUserIdAndReviewStatusIn(user.getId(), PENDING));
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
