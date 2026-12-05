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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Fixed expenses, paying them via linked transactions, and the monthly Safe to spend they feed. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class FixedExpenseIntegrationTest {

    private static final String TZ = "Asia/Kolkata";
    private static final String PASSWORD = "Str0ng!Pass";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void fixedExpensesAreSetAsideAndPayingOneIsNotCountedTwice() throws Exception {
        String token = registerAndLogin("+91 94444 00001");
        income(token, "40000");

        String rent = field(create(token, "{\"name\":\"Rent\",\"category\":\"HOUSING\",\"amount\":\"15000\",\"dueDay\":5}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paidThisMonth").value(false))
                .andExpect(jsonPath("$.countedAmount").value("15000.00")), "id");
        create(token, "{\"name\":\"Electricity\",\"category\":\"UTILITIES\",\"amount\":\"1800\"}").andExpect(status().isCreated());

        // 40000 - (15000 + 1800) = 23200 spendable, nothing spent yet.
        home(token)
                .andExpect(jsonPath("$.safeToSpend.preferredPeriod").value("MONTH"))
                .andExpect(jsonPath("$.safeToSpend.breakdown.fixedExpenses").value("16800.00"))
                .andExpect(jsonPath("$.safeToSpend.month.limit").value("23200.00"))
                .andExpect(jsonPath("$.safeToSpend.month.amount").value("23200.00"))
                .andExpect(jsonPath("$.fixedExpenses.length()").value(2));

        // Paying rent (a bit more than planned) via a linked transaction: actual replaces planned, not double-counted.
        mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Rent\",\"direction\":\"DEBIT\",\"amount\":\"15500\",\"category\":\"BILLS\",\"paymentMethod\":\"BANK_TRANSFER\","
                                + "\"occurredAt\":\"" + Instant.now() + "\",\"fixedExpenseId\":\"" + rent + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fixedExpenseId").value(rent));

        home(token)
                .andExpect(jsonPath("$.safeToSpend.breakdown.fixedExpenses").value("17300.00")) // 15500 actual + 1800 planned
                .andExpect(jsonPath("$.safeToSpend.breakdown.spent").value("0.00"))            // rent isn't everyday spending
                .andExpect(jsonPath("$.safeToSpend.month.amount").value("22700.00"))
                .andExpect(jsonPath("$.fixedExpenses[0].paidThisMonth").value(true))
                .andExpect(jsonPath("$.fixedExpenses[0].paidAmount").value("15500.00"));

        // An everyday purchase lowers what's left.
        mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Groceries\",\"direction\":\"DEBIT\",\"amount\":\"700\",\"category\":\"GROCERIES\",\"paymentMethod\":\"UPI\","
                                + "\"occurredAt\":\"" + Instant.now() + "\"}"))
                .andExpect(status().isCreated());
        home(token).andExpect(jsonPath("$.safeToSpend.month.amount").value("22000.00"));
    }

    @Test
    void periodPreferenceIsRemembered() throws Exception {
        String token = registerAndLogin("+91 94444 00002");
        income(token, "30000");

        mockMvc.perform(put("/api/v1/profile/safe-to-spend-period").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"period\":\"DAY\"}"))
                .andExpect(status().isNoContent());
        home(token).andExpect(jsonPath("$.safeToSpend.preferredPeriod").value("DAY"));

        mockMvc.perform(put("/api/v1/profile/safe-to-spend-period").header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"period\":\"YEAR\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void ownershipValidationAndDelete() throws Exception {
        String owner = registerAndLogin("+91 94444 00003");
        String other = registerAndLogin("+91 94444 00004");
        String id = field(create(owner, "{\"name\":\"EMI\",\"category\":\"EMI\",\"amount\":\"5000\",\"dueDay\":31}").andExpect(status().isCreated()), "id");

        mockMvc.perform(put("/api/v1/fixed-expenses/" + id).header("Authorization", bearer(other)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"x\",\"category\":\"EMI\",\"amount\":\"1\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(other)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"x\",\"direction\":\"DEBIT\",\"amount\":\"10\",\"category\":\"BILLS\",\"paymentMethod\":\"UPI\","
                                + "\"occurredAt\":\"" + Instant.now() + "\",\"fixedExpenseId\":\"" + id + "\"}"))
                .andExpect(status().isNotFound()); // can't link someone else's fixed expense
        mockMvc.perform(post("/api/v1/transactions").header("Authorization", bearer(owner)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"x\",\"direction\":\"CREDIT\",\"amount\":\"10\",\"category\":\"TRANSFER\",\"paymentMethod\":\"UPI\","
                                + "\"occurredAt\":\"" + Instant.now() + "\",\"fixedExpenseId\":\"" + id + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FIXED_EXPENSE_NEEDS_MONEY_OUT"));

        create(owner, "{\"name\":\"\",\"category\":\"EMI\",\"amount\":\"0\",\"dueDay\":32}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.amount").exists())
                .andExpect(jsonPath("$.errors.dueDay").exists());

        mockMvc.perform(delete("/api/v1/fixed-expenses/" + id).header("Authorization", bearer(other))).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/fixed-expenses/" + id).header("Authorization", bearer(owner))).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/fixed-expenses").param("tz", TZ).header("Authorization", bearer(owner)))
                .andExpect(jsonPath("$.length()").value(0));
    }

    private ResultActions create(String token, String body) throws Exception {
        return mockMvc.perform(post("/api/v1/fixed-expenses").param("tz", TZ).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions home(String token) throws Exception {
        return mockMvc.perform(get("/api/v1/home").param("tz", TZ).header("Authorization", bearer(token))).andExpect(status().isOk());
    }

    private void income(String token, String amount) throws Exception {
        mockMvc.perform(put("/api/v1/profile/money").header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyIncome\":\"" + amount + "\",\"currency\":\"INR\"}"))
                .andExpect(status().isOk());
    }

    private String registerAndLogin(String phone) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Fixed User\",\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}"))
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
