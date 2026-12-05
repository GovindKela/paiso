package com.paiso.entity.enums;

/** A user can have several. NONE ("No income right now") can't be combined with others. */
public enum IncomeSource {
    POCKET_MONEY,
    GIFTS,
    PART_TIME,
    SALARY,
    BUSINESS,
    FREELANCE,
    RENTAL,
    INVESTMENTS,
    PENSION,
    FAMILY_SUPPORT,
    OTHER,
    NONE
}
