package com.paiso.controller;

import com.paiso.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Bank-SMS import against real PostgreSQL: consent, idempotency, review, duplicates, learning, deletion. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class SmsImportIntegrationTest {

    private static final String TZ = "Asia/Kolkata";
    private static final String PASSWORD = "Str0ng!Pass";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void nothingIsAcceptedUntilImportIsTurnedOn() throws Exception {
        String token = registerAndLogin("+91 95555 00001");
        importBatch(token, item(ref('a'), Instant.now(), "DEBIT", "120", "SWIGGY", true))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SMS_IMPORT_DISABLED"));

        settings(token, true, null).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("IMPORT_FROM_REQUIRED"));
        settings(token, true, today().minusYears(2).toString()).andExpect(status().isBadRequest());
        settings(token, true, today().plusDays(1).toString()).andExpect(status().isBadRequest());
        settings(token, true, today().minusMonths(3).toString())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true));
    }

    @Test
    void importIsIdempotentAndOnlyConfirmedRowsCount() throws Exception {
        String token = registerAndLogin("+91 95555 00002");
        settings(token, true, today().minusDays(10).toString()).andExpect(status().isOk());
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);

        String batch = "[" + item(ref('1'), now.minus(1, ChronoUnit.HOURS), "DEBIT", "349.50", "SWIGGY*ORDER", true) + ","
                + item(ref('2'), now.minus(2, ChronoUnit.HOURS), "DEBIT", "999", "UNKNOWN MERCHANT", false) + ","
                + item(ref('3'), now.minus(40, ChronoUnit.DAYS), "DEBIT", "50", "OLD", true) + "]";

        importRaw(token, batch)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imported").value(2))
                .andExpect(jsonPath("$.needsReview").value(1))
                .andExpect(jsonPath("$.skippedOutOfRange").value(1)); // before the chosen start date

        importRaw(token, batch) // the phone retrying the same upload
                .andExpect(jsonPath("$.imported").value(0))
                .andExpect(jsonPath("$.skippedAlreadyImported").value(2));

        // Only the confident one counts; it was categorised as Food from "SWIGGY".
        home(token)
                .andExpect(jsonPath("$.transactions[?(@.title == 'SWIGGY*ORDER')].category").value("FOOD"))
                .andExpect(jsonPath("$.transactions[?(@.title == 'SWIGGY*ORDER')].source").value("SMS"))
                .andExpect(jsonPath("$.transactions[*].title", not(hasItem("UNKNOWN MERCHANT"))));
        mockMvc.perform(get("/api/v1/imports/sms/settings").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.pendingReview").value(1));

        String reviewId = field(mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$[0].transaction.reviewStatus").value("NEEDS_REVIEW")), "id");
        mockMvc.perform(post("/api/v1/imports/review/" + reviewId + "/confirm").header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        home(token).andExpect(jsonPath("$.transactions[*].title", hasItem("UNKNOWN MERCHANT")));
    }

    @Test
    void manualEntryAndSmsForTheSamePaymentAreFlaggedNotDoubleCounted() throws Exception {
        String token = registerAndLogin("+91 95555 00003");
        settings(token, true, today().minusDays(5).toString()).andExpect(status().isOk());
        Instant paidAt = Instant.now().minus(30, ChronoUnit.MINUTES).truncatedTo(ChronoUnit.SECONDS);

        mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Petrol\",\"direction\":\"DEBIT\",\"amount\":\"1500\",\"category\":\"TRAVEL\",\"paymentMethod\":\"CARD\",\"occurredAt\":\"" + paidAt + "\"}"))
                .andExpect(status().isCreated());
        importBatch(token, item(ref('4'), paidAt.plus(5, ChronoUnit.MINUTES), "DEBIT", "1500", "HP PETROL PUMP", true))
                .andExpect(jsonPath("$.possibleDuplicates").value(1));

        String smsId = field(mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$[0].transaction.reviewStatus").value("POSSIBLE_DUPLICATE"))
                .andExpect(jsonPath("$[0].duplicateOf.title").value("Petrol")), "id");

        mockMvc.perform(post("/api/v1/imports/review/" + smsId + "/merge").header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(token))).andExpect(jsonPath("$.length()").value(0));
        home(token).andExpect(jsonPath("$.transactions.length()").value(1));
        importBatch(token, item(ref('4'), paidAt.plus(5, ChronoUnit.MINUTES), "DEBIT", "1500", "HP PETROL PUMP", true))
                .andExpect(jsonPath("$.skippedAlreadyImported").value(1)); // the merged copy isn't imported again
    }

    @Test
    void recategorisingTeachesFutureImportsAndDataCanBeDeleted() throws Exception {
        String token = registerAndLogin("+91 95555 00004");
        settings(token, true, today().minusDays(5).toString()).andExpect(status().isOk());
        Instant at = Instant.now().minus(3, ChronoUnit.HOURS).truncatedTo(ChronoUnit.SECONDS);

        importBatch(token, item(ref('5'), at, "DEBIT", "200", "RAMESH STORES", true)).andExpect(jsonPath("$.imported").value(1));
        String id = field(home(token).andExpect(jsonPath("$.transactions[0].category").value("OTHER")), "id");

        mockMvc.perform(put("/api/v1/transactions/" + id).header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"RAMESH STORES\",\"direction\":\"DEBIT\",\"amount\":\"200\",\"category\":\"GROCERIES\",\"paymentMethod\":\"UPI\",\"occurredAt\":\"" + at + "\"}"))
                .andExpect(status().isOk());

        importBatch(token, item(ref('6'), at.plus(1, ChronoUnit.HOURS), "DEBIT", "80", "Ramesh Stores", true)).andExpect(jsonPath("$.imported").value(1));
        home(token).andExpect(jsonPath("$.transactions[?(@.amount == '80.00')].category").value("GROCERIES"));

        mockMvc.perform(delete("/api/v1/imports/sms/data").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.deleted").value(2));
        home(token).andExpect(jsonPath("$.transactions.length()").value(0));
    }

    @Test
    void dismissedItemsStayHiddenAndAreNotImportedAgain() throws Exception {
        String token = registerAndLogin("+91 95555 00007");
        settings(token, true, today().minusDays(5).toString()).andExpect(status().isOk());
        Instant at = Instant.now().minus(1, ChronoUnit.HOURS).truncatedTo(ChronoUnit.SECONDS);
        String unsure = item(ref('8'), at, "DEBIT", "77", "FEDERAL DEBIT", false);

        importBatch(token, unsure).andExpect(jsonPath("$.needsReview").value(1));
        String id = field(mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(token))), "id");
        mockMvc.perform(delete("/api/v1/imports/review/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());

        // The phone re-scans recent messages on every open: the dismissed SMS must not come back.
        importBatch(token, unsure)
                .andExpect(jsonPath("$.imported").value(0))
                .andExpect(jsonPath("$.skippedAlreadyImported").value(1));
        mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(token))).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/v1/imports/sms/settings").header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.pendingReview").value(0));
        home(token).andExpect(jsonPath("$.transactions.length()").value(0));
        // Hidden means hidden: it can't be confirmed, dismissed again or edited.
        mockMvc.perform(post("/api/v1/imports/review/" + id + "/confirm").header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/transactions/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
    }

    @Test
    void validationAndOwnership() throws Exception {
        String owner = registerAndLogin("+91 95555 00005");
        String other = registerAndLogin("+91 95555 00006");
        settings(owner, true, today().minusDays(5).toString()).andExpect(status().isOk());
        importBatch(owner, item(ref('7'), Instant.now(), "DEBIT", "10", "X", false)).andExpect(status().isOk());
        String reviewId = field(mockMvc.perform(get("/api/v1/imports/review").header("Authorization", bearer(owner))), "id");

        mockMvc.perform(post("/api/v1/imports/review/" + reviewId + "/confirm").header("Authorization", bearer(other)))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/imports/review/" + reviewId).header("Authorization", bearer(other)))
                .andExpect(status().isNotFound());

        importRaw(owner, "[" + item("not-a-hash", Instant.now(), "DEBIT", "0", "", true) + "]")
                .andExpect(status().isBadRequest());
        importRaw(owner, "[]").andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/imports/sms").contentType(MediaType.APPLICATION_JSON).content("{\"items\":[]}"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- helpers ----------

    private static String ref(char c) {
        return String.valueOf(c).repeat(64);
    }

    private static String item(String ref, Instant at, String direction, String amount, String merchant, boolean confident) {
        return "{\"externalRef\":\"" + ref + "\",\"occurredAt\":\"" + at + "\",\"direction\":\"" + direction + "\",\"amount\":\"" + amount
                + "\",\"merchant\":\"" + merchant + "\",\"paymentMethod\":\"UPI\",\"bank\":\"HDFC\",\"accountLast4\":\"1234\",\"confident\":" + confident + "}";
    }

    private ResultActions importBatch(String token, String item) throws Exception {
        return importRaw(token, "[" + item + "]");
    }

    private ResultActions importRaw(String token, String itemsJsonArray) throws Exception {
        return mockMvc.perform(post("/api/v1/imports/sms").param("tz", TZ).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content("{\"items\":" + itemsJsonArray + "}"));
    }

    private ResultActions settings(String token, boolean enabled, String from) throws Exception {
        String body = "{\"enabled\":" + enabled + (from == null ? "" : ",\"importFrom\":\"" + from + "\"") + "}";
        return mockMvc.perform(put("/api/v1/imports/sms/settings").param("tz", TZ).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions home(String token) throws Exception {
        return mockMvc.perform(get("/api/v1/home").param("tz", TZ).header("Authorization", bearer(token))).andExpect(status().isOk());
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneId.of(TZ));
    }

    private String registerAndLogin(String phone) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Sms User\",\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}"))
                .andExpect(status().isCreated());
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");
    }

    /** First occurrence of "name":"value" in the response body. */
    private static String field(ResultActions result, String name) throws Exception {
        String body = result.andReturn().getResponse().getContentAsString();
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"" + name + "\":\"([^\"]+)\"").matcher(body);
        return m.find() ? m.group(1) : null;
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
