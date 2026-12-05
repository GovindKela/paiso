package com.paiso.util;

import com.google.i18n.phonenumbers.NumberParseException;
import com.google.i18n.phonenumbers.PhoneNumberUtil;
import com.google.i18n.phonenumbers.Phonenumber.PhoneNumber;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Validates international phone numbers and converts them to canonical E.164 form. */
@Component
public class PhoneNumberNormalizer {

    private final PhoneNumberUtil phoneNumberUtil = PhoneNumberUtil.getInstance();

    /**
     * @param raw a number including its country code, e.g. "+91 98765 43210"
     * @return the E.164 form (e.g. "+919876543210"), or empty if the number is not valid
     */
    public Optional<String> toE164(String raw) {
        if (raw == null || !raw.strip().startsWith("+")) {
            return Optional.empty();
        }
        try {
            PhoneNumber number = phoneNumberUtil.parse(raw.strip(), null);
            if (!phoneNumberUtil.isValidNumber(number)) {
                return Optional.empty();
            }
            return Optional.of(phoneNumberUtil.format(number, PhoneNumberUtil.PhoneNumberFormat.E164));
        } catch (NumberParseException e) {
            return Optional.empty();
        }
    }
}
