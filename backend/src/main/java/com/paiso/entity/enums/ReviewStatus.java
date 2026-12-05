package com.paiso.entity.enums;

/** Only OK transactions count in totals, charts and Safe to spend; NEEDS_REVIEW and POSSIBLE_DUPLICATE wait in the review list. */
public enum ReviewStatus {
    OK,
    /** The phone wasn't confident about the parse. */
    NEEDS_REVIEW,
    /** Looks like a transaction the user already entered by hand. */
    POSSIBLE_DUPLICATE,
    /**
     * "Not a transaction" or "Same as my entry": hidden everywhere, but kept (with its externalRef) so the phone's
     * next inbox scan recognises the SMS and doesn't import it again.
     */
    DISMISSED
}
