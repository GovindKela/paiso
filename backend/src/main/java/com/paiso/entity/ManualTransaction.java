package com.paiso.entity;

import com.paiso.entity.enums.PaymentMethod;
import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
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
}
