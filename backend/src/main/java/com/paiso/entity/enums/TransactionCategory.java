package com.paiso.entity.enums;

/**
 * Spending categories are money out; income categories are money in. TRANSFER and OTHER can be
 * either (e.g. money sent to or received from a friend).
 */
public enum TransactionCategory {
    FOOD,
    GROCERIES,
    TRAVEL,
    SHOPPING,
    BILLS,
    ENTERTAINMENT,
    HEALTH,
    TRANSFER,
    OTHER,
    SALARY,
    POCKET_MONEY,
    GIFT,
    REFUND,
    /** Shown as "Other income". */
    INCOME;

    public boolean isIncome() {
        return this == SALARY || this == POCKET_MONEY || this == GIFT || this == REFUND || this == INCOME;
    }

    public boolean allows(TransactionDirection direction) {
        if (this == TRANSFER || this == OTHER) {
            return true;
        }
        return isIncome() == (direction == TransactionDirection.CREDIT);
    }
}
