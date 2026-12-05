package com.paiso.dto.response;

import java.time.Instant;
import java.time.LocalDate;

/** Response shapes for bank-SMS import. */
public final class SmsImportResponses {

    private SmsImportResponses() {
    }

    /** What happened to one uploaded batch. */
    public record ImportResult(
            int imported,
            /* Already imported before (same externalRef), e.g. a retried upload. */
            int skippedAlreadyImported,
            /* Before the chosen start date, older than 1 year, or in the future. */
            int skippedOutOfRange,
            int needsReview,
            int possibleDuplicates) {
    }

    public record Settings(
            boolean enabled,
            LocalDate importFrom,
            Instant lastSyncedAt,
            /* Imported transactions waiting for the user's review. */
            long pendingReview) {
    }

    /** A transaction to review, plus the manual entry it may repeat (for POSSIBLE_DUPLICATE). */
    public record ReviewItem(TransactionResponse transaction, TransactionResponse duplicateOf) {
    }
}
