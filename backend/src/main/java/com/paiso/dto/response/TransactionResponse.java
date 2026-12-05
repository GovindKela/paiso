package com.paiso.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Money is sent as a decimal string ("250.00") so no client ever does float math on it.
 * {@code source} tells the client which rows the user can edit (MANUAL) and which are generated samples.
 */
public record TransactionResponse(
        UUID id,
        String title,
        TransactionCategory category,
        PaymentMethod paymentMethod,
        TransactionDirection direction,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount,
        Instant occurredAt,
        Source source,
        String note,
        /* The fixed expense this pays, if any (its amount then isn't counted twice). */
        UUID fixedExpenseId,
        ReviewStatus reviewStatus,
        /* SMS imports: bank name and last 4 digits of the account, for display. */
        String bank,
        String accountLast4) {

    /** SAMPLE = generated, MANUAL = typed by the user, SMS = imported from a bank SMS. MANUAL and SMS are editable. */
    public enum Source { SAMPLE, MANUAL, SMS }

    /** A generated sample row (no note). */
    public TransactionResponse(UUID id, String title, TransactionCategory category, PaymentMethod paymentMethod,
                               TransactionDirection direction, BigDecimal amount, Instant occurredAt) {
        this(id, title, category, paymentMethod, direction, amount, occurredAt, Source.SAMPLE, null, null, ReviewStatus.OK, null, null);
    }
}
