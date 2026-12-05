package com.paiso.entity;

import com.paiso.entity.enums.AgeGroup;
import com.paiso.entity.enums.IncomeSource;
import com.paiso.entity.enums.Purpose;
import com.paiso.entity.enums.SafeToSpendPeriod;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String fullName;

    /** Always stored in E.164 format, e.g. +919876543210. */
    @Column(nullable = false, unique = true, length = 20)
    private String phone;

    /** Optional; stored lower-cased. */
    @Column(unique = true, length = 254)
    private String email;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false)
    private int failedLoginAttempts;

    private Instant lockedUntil;

    /** Drives "safe to spend" and goal affordability. 0 is allowed (kids, students); null = not set yet. */
    @Column(precision = 10, scale = 2)
    private BigDecimal monthlyIncome;

    /** ISO 4217. Only INR for now. */
    @Column(nullable = false, length = 3)
    private String currency = "INR";

    /** When the profile photo last changed; null = no photo. Doubles as a cache-busting version. */
    private Instant photoUpdatedAt;

    /** Null until answered; the app asks for it before anything else. */
    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private AgeGroup ageGroup;

    @ElementCollection
    @CollectionTable(name = "user_purposes", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "purpose", length = 30)
    @Enumerated(EnumType.STRING)
    private Set<Purpose> purposes = EnumSet.noneOf(Purpose.class);

    @ElementCollection
    @CollectionTable(name = "user_income_sources", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "source", length = 20)
    @Enumerated(EnumType.STRING)
    private Set<IncomeSource> incomeSources = EnumSet.noneOf(IncomeSource.class);

    private Instant termsAcceptedAt;

    /**
     * shortcut: accounts created before sign-up existed see generated sample transactions; new
     * accounts start empty. Remove with the sample generator once real data import exists.
     */
    @Column(nullable = false)
    private boolean sampleDataEnabled;

    /** Bank-SMS import (the permission itself lives on the phone; this records the user's choice). */
    @Column(nullable = false)
    private boolean smsImportEnabled;

    private java.time.LocalDate smsImportFrom;

    private Instant smsLastSyncedAt;

    /** Which Safe to spend view Home opens with. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 5)
    private SafeToSpendPeriod safeToSpendPeriod = SafeToSpendPeriod.MONTH;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected User() {
        // for JPA
    }

    public User(String fullName, String phone, String email, String passwordHash) {
        this.fullName = fullName;
        this.phone = phone;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public boolean isLockedAt(Instant now) {
        return lockedUntil != null && now.isBefore(lockedUntil);
    }

    /** Counts a failed login; locks the account once {@code maxAttempts} is reached. */
    public void recordFailedLogin(Instant now, int maxAttempts, Duration lockoutDuration) {
        failedLoginAttempts++;
        if (failedLoginAttempts >= maxAttempts) {
            lockedUntil = now.plus(lockoutDuration);
            failedLoginAttempts = 0;
        }
    }

    public void resetFailedLogins() {
        failedLoginAttempts = 0;
        lockedUntil = null;
    }

    public void updateDetails(String fullName, String email) {
        this.fullName = fullName;
        this.email = email;
    }

    public void updateMoneySettings(BigDecimal monthlyIncome, String currency) {
        this.monthlyIncome = monthlyIncome;
        this.currency = currency;
    }

    public void changePasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public void acceptTerms(Instant now) {
        this.termsAcceptedAt = now;
    }

    public void updateAbout(AgeGroup ageGroup, Set<Purpose> purposes, Set<IncomeSource> incomeSources) {
        this.ageGroup = ageGroup;
        this.purposes.clear();
        this.purposes.addAll(purposes);
        this.incomeSources.clear();
        this.incomeSources.addAll(incomeSources);
    }

    public AgeGroup getAgeGroup() {
        return ageGroup;
    }

    public Set<Purpose> getPurposes() {
        return purposes;
    }

    public Set<IncomeSource> getIncomeSources() {
        return incomeSources;
    }

    public Instant getTermsAcceptedAt() {
        return termsAcceptedAt;
    }

    public SafeToSpendPeriod getSafeToSpendPeriod() {
        return safeToSpendPeriod;
    }

    public void setSafeToSpendPeriod(SafeToSpendPeriod safeToSpendPeriod) {
        this.safeToSpendPeriod = safeToSpendPeriod;
    }

    /** Turning import on also ends the generated sample data: real transactions take over. */
    public void updateSmsImport(boolean enabled, java.time.LocalDate from) {
        this.smsImportEnabled = enabled;
        this.smsImportFrom = from;
        if (enabled) {
            this.sampleDataEnabled = false;
        }
    }

    public void markSmsSynced(Instant now) {
        this.smsLastSyncedAt = now;
    }

    public boolean isSmsImportEnabled() {
        return smsImportEnabled;
    }

    public java.time.LocalDate getSmsImportFrom() {
        return smsImportFrom;
    }

    public Instant getSmsLastSyncedAt() {
        return smsLastSyncedAt;
    }

    public boolean isSampleDataEnabled() {
        return sampleDataEnabled;
    }

    public void setPhotoUpdatedAt(Instant photoUpdatedAt) {
        this.photoUpdatedAt = photoUpdatedAt;
    }

    public BigDecimal getMonthlyIncome() {
        return monthlyIncome;
    }

    public String getCurrency() {
        return currency;
    }

    public Instant getPhotoUpdatedAt() {
        return photoUpdatedAt;
    }

    public UUID getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getPhone() {
        return phone;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public int getFailedLoginAttempts() {
        return failedLoginAttempts;
    }

    public Instant getLockedUntil() {
        return lockedUntil;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
