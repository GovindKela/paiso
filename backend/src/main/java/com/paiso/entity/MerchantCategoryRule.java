package com.paiso.entity;

import com.paiso.entity.enums.TransactionCategory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

/** "Transactions from this merchant are this category" for one user, learned from their corrections. */
@Entity
@Table(name = "merchant_category_rules")
public class MerchantCategoryRule {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 60, updatable = false)
    private String merchantKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TransactionCategory category;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    protected MerchantCategoryRule() {
        // for JPA
    }

    public MerchantCategoryRule(UUID userId, String merchantKey, TransactionCategory category) {
        this.userId = userId;
        this.merchantKey = merchantKey;
        this.category = category;
    }

    public void setCategory(TransactionCategory category) {
        this.category = category;
    }

    public String getMerchantKey() {
        return merchantKey;
    }

    public TransactionCategory getCategory() {
        return category;
    }
}
