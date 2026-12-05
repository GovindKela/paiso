package com.paiso.dto.request;

import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionDirection;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * A batch of transactions the phone parsed from bank SMS. Only extracted fields: there is deliberately
 * no field for the message text, so raw SMS (and any OTP in them) can't reach the server.
 */
public record SmsImportRequest(
        @NotEmpty(message = "Send at least one transaction")
        @Size(max = 200, message = "Send at most 200 transactions per batch")
        List<@Valid @NotNull Item> items) {

    public record Item(
            /* SHA-256 hex of the message identity, computed on the phone; the same SMS always gives the same ref. */
            @NotNull @Pattern(regexp = "^[a-f0-9]{64}$", message = "externalRef must be a lowercase SHA-256 hex string")
            String externalRef,

            @NotNull Instant occurredAt,

            @NotNull TransactionDirection direction,

            @NotNull
            @DecimalMin(value = "1.00", message = "Amount must be at least 1")
            @DecimalMax(value = "10000000.00", message = "Amount can be at most 1,00,00,000")
            @Digits(integer = 8, fraction = 2, message = "Use at most 2 decimal places")
            BigDecimal amount,

            /* Merchant, payee or UPI id as found in the SMS. */
            @NotBlank @Size(max = 60) String merchant,

            @NotNull PaymentMethod paymentMethod,

            @Size(max = 30) String bank,

            @Pattern(regexp = "^[0-9]{4}$", message = "accountLast4 must be 4 digits") String accountLast4,

            /* false = the phone's parser wasn't sure; the transaction waits for review instead of counting. */
            @NotNull Boolean confident) {
    }
}
