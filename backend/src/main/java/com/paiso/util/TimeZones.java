package com.paiso.util;

import com.paiso.exception.InvalidRequestException;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.time.ZoneOffset;

public final class TimeZones {

    private TimeZones() {
    }

    /**
     * The client's IANA zone (e.g. "Asia/Kolkata") decides what "today" and each day boundary mean.
     * shortcut: sent per request by the browser; move to a saved user preference once profiles exist.
     */
    public static ZoneId parseOrUtc(String zone) {
        if (zone == null || zone.isBlank()) {
            return ZoneOffset.UTC;
        }
        try {
            return ZoneId.of(zone);
        } catch (DateTimeException e) {
            throw new InvalidRequestException("INVALID_TIME_ZONE", "Unknown time zone.");
        }
    }
}
