package com.paiso.repository;

import com.paiso.entity.MerchantCategoryRule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MerchantCategoryRuleRepository extends JpaRepository<MerchantCategoryRule, UUID> {

    Optional<MerchantCategoryRule> findByUserIdAndMerchantKey(UUID userId, String merchantKey);

    List<MerchantCategoryRule> findByUserId(UUID userId);
}
