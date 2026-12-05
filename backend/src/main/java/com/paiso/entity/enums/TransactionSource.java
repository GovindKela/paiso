package com.paiso.entity.enums;

/** Where a stored transaction came from. (Generated sample rows are never stored.) */
public enum TransactionSource {
    MANUAL,
    /** Parsed from a bank SMS on the user's phone. */
    SMS
}
