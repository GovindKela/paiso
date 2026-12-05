package com.paiso.util;

import com.paiso.entity.enums.TransactionCategory;
import com.paiso.entity.enums.TransactionDirection;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Suggests a category for an imported transaction from its merchant text. A user's own learned rule
 * (see MerchantCategoryRule) always wins; this is the built-in fallback.
 * shortcut: keyword list for common Indian merchants; grow it (or move it to a table) as imports reveal gaps.
 */
public final class MerchantCategorizer {

    private static final int MAX_KEY_LENGTH = 60;

    /** Checked in order; the first keyword contained in the merchant key wins. */
    private static final Map<String, TransactionCategory> KEYWORDS = new LinkedHashMap<>();

    static {
        put(TransactionCategory.SALARY, "salary", "payroll");
        put(TransactionCategory.REFUND, "refund", "reversal", "cashback");
        put(TransactionCategory.FOOD, "swiggy", "zomato", "dominos", "mcdonald", "kfc", "starbucks", "chai", "cafe", "restaurant", "eatsure");
        put(TransactionCategory.GROCERIES, "bigbasket", "blinkit", "zepto", "dmart", "instamart", "grocer", "jiomart", "more retail", "vegetable");
        put(TransactionCategory.TRAVEL, "uber", "ola", "rapido", "irctc", "metro", "petrol", "fuel", "indigo", "makemytrip", "redbus", "fastag");
        put(TransactionCategory.SHOPPING, "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "tata cliq");
        put(TransactionCategory.BILLS, "electricity", "bescom", "tata power", "adani", "recharge", "jio", "airtel", "vodafone", "broadband", "gas", "water bill", "emi", "loan", "insurance", "lic");
        put(TransactionCategory.ENTERTAINMENT, "netflix", "hotstar", "spotify", "bookmyshow", "prime video", "youtube", "pvr", "inox");
        put(TransactionCategory.HEALTH, "apollo", "pharm", "medplus", "1mg", "netmeds", "hospital", "clinic", "diagnostic");
    }

    private MerchantCategorizer() {
    }

    private static void put(TransactionCategory category, String... keywords) {
        for (String k : List.of(keywords)) {
            KEYWORDS.put(k, category);
        }
    }

    /** Lower-case, letters/digits/spaces only, single spaces, at most 60 chars. "SWIGGY*Order#12" -> "swiggy order 12". */
    public static String normalize(String merchant) {
        String key = merchant.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim().replaceAll("\\s+", " ");
        return key.length() > MAX_KEY_LENGTH ? key.substring(0, MAX_KEY_LENGTH).trim() : key;
    }

    /** Built-in suggestion, always valid for the direction (money in can't be "Food", and so on). */
    public static TransactionCategory suggest(String merchantKey, TransactionDirection direction) {
        for (Map.Entry<String, TransactionCategory> e : KEYWORDS.entrySet()) {
            if (merchantKey.contains(e.getKey()) && e.getValue().allows(direction)) {
                return e.getValue();
            }
        }
        return direction == TransactionDirection.CREDIT ? TransactionCategory.INCOME : TransactionCategory.OTHER;
    }
}
