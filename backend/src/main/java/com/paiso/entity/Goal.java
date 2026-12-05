package com.paiso.entity;

import com.paiso.entity.enums.GoalType;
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
import java.util.UUID;

@Entity
@Table(name = "goals")
public class Goal {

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
    private GoalType type;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal targetAmount;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal savedAmount = BigDecimal.ZERO.setScale(2);

    @Column(nullable = false)
    private LocalDate deadline;

    @Column(length = 200)
    private String note;

    private Instant completedAt;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected Goal() {
        // for JPA
    }

    public Goal(User user, String name, GoalType type, BigDecimal targetAmount, LocalDate deadline, String note) {
        this.user = user;
        update(name, type, targetAmount, deadline, note);
    }

    public final void update(String name, GoalType type, BigDecimal targetAmount, LocalDate deadline, String note) {
        this.name = name;
        this.type = type;
        this.targetAmount = targetAmount;
        this.deadline = deadline;
        this.note = note;
    }

    /** Applies a signed change to the saved amount. Callers must ensure the result stays >= 0. */
    public void addToSaved(BigDecimal delta) {
        savedAmount = savedAmount.add(delta);
    }

    /** Keeps {@code completedAt} in sync with saved >= target (a withdrawal or bigger target can reopen it). */
    public void refreshCompletion(Instant now) {
        boolean reached = savedAmount.compareTo(targetAmount) >= 0;
        if (reached && completedAt == null) {
            completedAt = now;
        } else if (!reached) {
            completedAt = null;
        }
    }

    public boolean isCompleted() {
        return completedAt != null;
    }

    public UUID getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public String getName() {
        return name;
    }

    public GoalType getType() {
        return type;
    }

    public BigDecimal getTargetAmount() {
        return targetAmount;
    }

    public BigDecimal getSavedAmount() {
        return savedAmount;
    }

    public LocalDate getDeadline() {
        return deadline;
    }

    public String getNote() {
        return note;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
