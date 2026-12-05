package com.paiso.entity;

import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.ReviewStatus;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import com.paiso.entity.enums.TransactionSource;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** A transaction the user entered by hand. */
@Entity
@Table(name = "transactions")
public class ManualTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User user;

    @Column(nullable = false, length = 60)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 6)
    private TransactionDirection direction;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private Instant occurredAt;

    @Column(length = 200)
    private String note;

    /** Set when this transaction is the payment of one of the user's fixed expenses. */
    private UUID fixedExpenseId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private TransactionSource source = TransactionSource.MANUAL;

    /** SMS imports only: client-computed hash of the message identity, unique per user. */
    @Column(length = 64, updatable = false)
    private String externalRef;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReviewStatus reviewStatus = ReviewStatus.OK;

    @Column(length = 30)
    private String bank;

    @Column(length = 4)
    private String accountLast4;

    /** Normalised merchant from the SMS, used for learned category rules. */
    @Column(length = 60)
    private String merchantKey;

    /** For POSSIBLE_DUPLICATE: the manual entry this seems to repeat. */
    private UUID duplicateOfId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected ManualTransaction() {
        // for JPA
    }

    public ManualTransaction(User user) {
        this.user = user;
    }

    /** A transaction imported from a bank SMS (parsed on the user's phone). */
    public static ManualTransaction fromSms(User user, String externalRef, String bank, String accountLast4, String merchantKey) {
        ManualTransaction t = new ManualTransaction(user);
        t.source = TransactionSource.SMS;
        t.externalRef = externalRef;
        t.bank = bank;
        t.accountLast4 = accountLast4;
        t.merchantKey = merchantKey;
        return t;
    }

    public void markReview(ReviewStatus status, UUID duplicateOfId) {
        this.reviewStatus = status;
        this.duplicateOfId = status == ReviewStatus.POSSIBLE_DUPLICATE ? duplicateOfId : null;
    }

    public void update(String title, TransactionCategory category, PaymentMethod paymentMethod,
                       TransactionDirection direction, BigDecimal amount, Instant occurredAt, String note, UUID fixedExpenseId) {
        this.title = title;
        this.category = category;
        this.paymentMethod = paymentMethod;
        this.direction = direction;
        this.amount = amount;
        this.occurredAt = occurredAt;
        this.note = note;
        this.fixedExpenseId = fixedExpenseId;
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public TransactionCategory getCategory() {
        return category;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod;
    }

    public TransactionDirection getDirection() {
        return direction;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }

    public String getNote() {
        return note;
    }

    public UUID getFixedExpenseId() {
        return fixedExpenseId;
    }

    public TransactionSource getSource() {
        return source;
    }

    public String getExternalRef() {
        return externalRef;
    }

    public ReviewStatus getReviewStatus() {
        return reviewStatus;
    }

    public String getBank() {
        return bank;
    }

    public String getAccountLast4() {
        return accountLast4;
    }

    public String getMerchantKey() {
        return merchantKey;
    }

    public UUID getDuplicateOfId() {
        return duplicateOfId;
    }
}
