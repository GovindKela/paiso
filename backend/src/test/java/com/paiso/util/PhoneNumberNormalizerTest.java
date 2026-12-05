package com.paiso.util;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PhoneNumberNormalizerTest {

    private final PhoneNumberNormalizer normalizer = new PhoneNumberNormalizer();

    @Test
    void normalizesFormattedNumbersToE164() {
        assertThat(normalizer.toE164("+91 98765 43210")).contains("+919876543210");
        assertThat(normalizer.toE164("+1 (415) 555-2671")).contains("+14155552671");
        assertThat(normalizer.toE164("+44 7911 123456")).contains("+447911123456");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"9876543210", "+91 12345", "+999 1234567", "abc", "+91 0000000000"})
    void rejectsInvalidOrCountrylessNumbers(String raw) {
        assertThat(normalizer.toE164(raw)).isEmpty();
    }
}
