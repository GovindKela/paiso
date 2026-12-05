package com.paiso.entity;

import com.paiso.entity.enums.FixedExpenseCategory;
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
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.UUID;

/** A cost that repeats every month (rent, bills, EMI) and is set aside before Safe to spend. */
@Entity
@Table(name = "fixed_expenses")
public class FixedExpense {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User user;

    @Column(nullable = false, length = 60)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FixedExpenseCategory category;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    /** 1-31 or null. */
    private Short dueDay;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected FixedExpense() {
        // for JPA
    }

    public FixedExpense(User user) {
        this.user = user;
    }

    public void update(String name, FixedExpenseCategory category, BigDecimal amount, Integer dueDay) {
        this.name = name;
        this.category = category;
        this.amount = amount;
        this.dueDay = dueDay == null ? null : dueDay.shortValue();
    }

    /** This month's due date; a due day past the month's end (e.g. 31 in April) falls on the last day. */
    public LocalDate dueDateIn(YearMonth month) {
        return dueDay == null ? null : month.atDay(Math.min(dueDay, month.lengthOfMonth()));
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public FixedExpenseCategory getCategory() {
        return category;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public Integer getDueDay() {
        return dueDay == null ? null : dueDay.intValue();
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
