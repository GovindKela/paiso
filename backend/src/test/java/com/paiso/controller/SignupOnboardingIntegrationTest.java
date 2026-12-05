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

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Sign-up, the onboarding questions, and what a brand-new account sees. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class SignupOnboardingIntegrationTest {

    private static final String TZ = "Asia/Kolkata";
    private static final String PASSWORD = "Str0ng!Pass";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void termsMustBeAccepted() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"New\",\"phone\":\"+919333300001\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.acceptedTerms").exists());
    }

    @Test
    void newAccountStartsEmptyAndNeedsOnboarding() throws Exception {
        String token = registerAndLogin("+91 93333 00002", true);

        mockMvc.perform(get("/api/v1/home").param("tz", TZ).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactions.length()").value(0)) // no sample data for new accounts
                .andExpect(jsonPath("$.safeToSpend").doesNotExist())     // no income yet
                .andExpect(jsonPath("$.gettingStarted.addedTransaction").value(false))
                .andExpect(jsonPath("$.gettingStarted.createdGoal").value(false))
                .andExpect(jsonPath("$.gettingStarted.completedProfile").value(false));

        mockMvc.perform(get("/api/v1/activity").param("tz", TZ).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.transactions.totalItems").value(0))
                .andExpect(jsonPath("$.totals.spent").value("0.00"));
    }

    @Test
    void onboardingAnswersAreSavedAndCompleteTheProfile() throws Exception {
        String token = registerAndLogin("+91 93333 00003", false);

        about(token, "{\"ageGroup\":\"AGE_18_24\",\"purposes\":[],\"incomeSources\":[]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ageGroup").value("AGE_18_24"))
                .andExpect(jsonPath("$.profileComplete").value(false));
        about(token, "{\"ageGroup\":\"AGE_18_24\",\"purposes\":[\"TRACK_SPENDING\",\"SAVE_MORE\"],\"incomeSources\":[\"SALARY\",\"FREELANCE\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.purposes", containsInAnyOrder("TRACK_SPENDING", "SAVE_MORE")))
                .andExpect(jsonPath("$.incomeSources", containsInAnyOrder("SALARY", "FREELANCE")));
        mockMvc.perform(put("/api/v1/profile/money").header("Authorization", bearer(token)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyIncome\":\"30000\",\"currency\":\"INR\"}"))
                .andExpect(jsonPath("$.profileComplete").value(true));

        // Login now reports the age group, so the app skips onboarding.
        mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+919333300003\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(jsonPath("$.user.ageGroup").value("AGE_18_24"));
        mockMvc.perform(get("/api/v1/home").param("tz", TZ).header("Authorization", bearer(token)))
                .andExpect(jsonPath("$.safeToSpend.month.limit").exists())
                .andExpect(jsonPath("$.gettingStarted.completedProfile").value(true));
    }

    @Test
    void aboutValidation() throws Exception {
        String token = registerAndLogin("+91 93333 00004", false);

        about(token, "{\"purposes\":[]}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.ageGroup").exists());
        about(token, "{\"ageGroup\":\"AGE_13_17\",\"incomeSources\":[\"NONE\",\"POCKET_MONEY\"]}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_INCOME_SOURCES"));
        about(token, "{\"ageGroup\":\"AGE_99\"}").andExpect(status().isBadRequest());
    }

    private org.springframework.test.web.servlet.ResultActions about(String token, String body) throws Exception {
        return mockMvc.perform(put("/api/v1/profile/about").header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private String registerAndLogin(String phone, boolean checkLoginHasNoAge) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"New User\",\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}"))
                .andExpect(status().isCreated());
        var login = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk());
        if (checkLoginHasNoAge) {
            login.andExpect(jsonPath("$.user.ageGroup").doesNotExist());
        }
        return login.andReturn().getResponse().getContentAsString().replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
