package com.paiso.util;

import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MerchantCategorizerTest {

    @Test
    void normalizesMerchantText() {
        assertThat(MerchantCategorizer.normalize("SWIGGY*Order#12")).isEqualTo("swiggy order 12");
        assertThat(MerchantCategorizer.normalize("  zomato@paytm  ")).isEqualTo("zomato paytm");
        assertThat(MerchantCategorizer.normalize("x".repeat(80))).hasSize(60);
    }

    @Test
    void suggestsByKeywordAndRespectsDirection() {
        assertThat(MerchantCategorizer.suggest("swiggy order", TransactionDirection.DEBIT)).isEqualTo(TransactionCategory.FOOD);
        assertThat(MerchantCategorizer.suggest("uber india", TransactionDirection.DEBIT)).isEqualTo(TransactionCategory.TRAVEL);
        assertThat(MerchantCategorizer.suggest("acme corp salary", TransactionDirection.CREDIT)).isEqualTo(TransactionCategory.SALARY);
        assertThat(MerchantCategorizer.suggest("amazon refund", TransactionDirection.CREDIT)).isEqualTo(TransactionCategory.REFUND);
        // Money in from a food app can't be "Food": falls back to Other income.
        assertThat(MerchantCategorizer.suggest("swiggy", TransactionDirection.CREDIT)).isEqualTo(TransactionCategory.INCOME);
        assertThat(MerchantCategorizer.suggest("ramesh kumar", TransactionDirection.DEBIT)).isEqualTo(TransactionCategory.OTHER);
    }
}
