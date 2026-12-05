package com.paiso.entity.enums;

/**
 * Why a refresh token stopped working. Only a ROTATED token being presented again means it was copied
 * (theft); the other reasons are normal, e.g. a device that was signed out still trying to refresh.
 */
public enum RevocationReason {
    /** Exchanged for a new token on refresh. Reuse = theft signal. */
    ROTATED,
    /** The user logged out on that device. */
    LOGGED_OUT,
    /** Ended from another device ("log out other devices" or a password change). */
    SIGNED_OUT_ELSEWHERE,
    /** Revoked because a rotated token was reused. */
    REUSE_DETECTED
}
