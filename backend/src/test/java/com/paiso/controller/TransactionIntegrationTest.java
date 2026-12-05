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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Manual transactions against real PostgreSQL, and how they show up on Home and Activity. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class TransactionIntegrationTest {

    private static final String TZ = "Asia/Kolkata";
    private static final String PASSWORD = "Str0ng!Pass";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void addedTransactionAppearsOnHomeAndActivityAndCanBeEditedAndDeleted() throws Exception {
        String token = registerAndLogin("+91 92222 00001");
        String now = Instant.now().truncatedTo(ChronoUnit.SECONDS).toString();

        String id = field(create(token, json("Lunch with Riya", "DEBIT", "345.50", "FOOD", "UPI", now, "Birthday treat"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.source").value("MANUAL"))
                .andExpect(jsonPath("$.amount").value("345.50"))
                .andExpect(jsonPath("$.note").value("Birthday treat")), "id");

        mockMvc.perform(get("/api/v1/home").param("tz", TZ).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.transactions[*].id", hasItem(id)))
                .andExpect(jsonPath("$.transactions[?(@.id == '" + id + "')].source").value("MANUAL"));

        mockMvc.perform(put("/api/v1/transactions/" + id).header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Lunch with Riya", "DEBIT", "400", "FOOD", "CASH", now, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value("400.00"))
                .andExpect(jsonPath("$.paymentMethod").value("CASH"))
                .andExpect(jsonPath("$.note").doesNotExist());

        mockMvc.perform(delete("/api/v1/transactions/" + id).header("Authorization", bearer(token))).andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/transactions/" + id).header("Authorization", bearer(token))).andExpect(status().isNotFound());
    }

    @Test
    void backdatedTransactionLandsOnItsDayInActivity() throws Exception {
        String token = registerAndLogin("+91 92222 00002");
        LocalDate tenDaysAgo = LocalDate.now(ZoneId.of(TZ)).minusDays(10);
        String at = tenDaysAgo.atTime(12, 0).atZone(ZoneId.of(TZ)).toInstant().toString();

        String id = field(create(token, json("Pocket money", "CREDIT", "500", "POCKET_MONEY", "CASH", at, null))
                .andExpect(status().isCreated()), "id");

        mockMvc.perform(get("/api/v1/activity").param("tz", TZ).param("from", tenDaysAgo.toString()).param("to", tenDaysAgo.toString())
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions.items[*].id", hasItem(id)));
    }

    @Test
    void ownershipAndValidation() throws Exception {
        String owner = registerAndLogin("+91 92222 00003");
        String other = registerAndLogin("+91 92222 00004");
        String now = Instant.now().toString();
        String id = field(create(owner, json("Petrol", "DEBIT", "1000", "TRAVEL", "CARD", now, null)).andExpect(status().isCreated()), "id");

        mockMvc.perform(put("/api/v1/transactions/" + id).header("Authorization", bearer(other))
                        .contentType(MediaType.APPLICATION_JSON).content(json("x", "DEBIT", "1", "TRAVEL", "CARD", now, null)))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/transactions/" + id).header("Authorization", bearer(other))).andExpect(status().isNotFound());

        create(owner, json("", "DEBIT", "0.5", "FOOD", "UPI", now, null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists())
                .andExpect(jsonPath("$.errors.amount").exists());
        create(owner, json("Salary", "DEBIT", "100", "SALARY", "BANK_TRANSFER", now, null)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CATEGORY_DIRECTION_MISMATCH"));
        create(owner, json("Later", "DEBIT", "100", "FOOD", "UPI", Instant.now().plus(1, ChronoUnit.DAYS).toString(), null))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_DATE"));
        mockMvc.perform(post("/api/v1/transactions").contentType(MediaType.APPLICATION_JSON)
                        .content(json("x", "DEBIT", "1", "FOOD", "UPI", now, null)))
                .andExpect(status().isUnauthorized());
    }

    private ResultActions create(String token, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private static String json(String title, String direction, String amount, String category, String method, String at, String note) {
        return "{\"title\":\"" + title + "\",\"direction\":\"" + direction + "\",\"amount\":\"" + amount + "\",\"category\":\"" + category
                + "\",\"paymentMethod\":\"" + method + "\",\"occurredAt\":\"" + at + "\""
                + (note == null ? "" : ",\"note\":\"" + note + "\"") + "}";
    }

    private String registerAndLogin(String phone) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Txn User\",\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}"))
                .andExpect(status().isCreated());
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");
    }

    private static String field(ResultActions result, String name) throws Exception {
        return result.andReturn().getResponse().getContentAsString().replaceAll(".*\"" + name + "\":\"([^\"]+)\".*", "$1");
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
