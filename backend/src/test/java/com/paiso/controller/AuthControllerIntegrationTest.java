package com.paiso.controller;

import com.paiso.TestcontainersConfiguration;
import com.paiso.security.RefreshTokenCookies;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** End-to-end auth flow against a real PostgreSQL (Testcontainers; Docker must be running). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class AuthControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    private static final String PASSWORD = "Str0ng!Pass";

    @Test
    void registerLoginRefreshLogoutFlow() throws Exception {
        register("+91 98765 43210", "asha@example.com");

        MvcResult login = login("+919876543210", PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.phone").value("+919876543210"))
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(header().string("Set-Cookie", containsString("HttpOnly")))
                .andExpect(header().string("Set-Cookie", containsString("SameSite=Strict")))
                .andExpect(header().string("Set-Cookie", containsString("Secure")))
                .andReturn();
        Cookie firstCookie = login.getResponse().getCookie(RefreshTokenCookies.COOKIE_NAME);

        MvcResult refreshed = mockMvc.perform(post("/api/v1/auth/refresh").cookie(firstCookie))
                .andExpect(status().isOk())
                .andReturn();
        Cookie rotatedCookie = refreshed.getResponse().getCookie(RefreshTokenCookies.COOKIE_NAME);

        // Replaying the old token is treated as theft: rejected, and the rotated session is revoked too.
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(firstCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_SESSION"));
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(rotatedCookie))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/logout").cookie(rotatedCookie))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));
    }

    @Test
    void androidClientGetsRefreshTokenInBodyAndNoCookie() throws Exception {
        register("+91 98888 77777", null);

        MvcResult login = mockMvc.perform(post("/api/v1/auth/login").header("X-Paiso-Client", "android")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+919888877777\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(header().doesNotExist("Set-Cookie"))
                .andReturn();
        String refreshToken = login.getResponse().getContentAsString().replaceAll(".*\"refreshToken\":\"([^\"]+)\".*", "$1");

        MvcResult refreshed = mockMvc.perform(post("/api/v1/auth/refresh").header("X-Paiso-Client", "android")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();
        String rotated = refreshed.getResponse().getContentAsString().replaceAll(".*\"refreshToken\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/v1/auth/logout").contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\"" + rotated + "\"}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/auth/refresh").header("X-Paiso-Client", "android")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\"" + rotated + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordAndUnknownPhoneGiveSameResponse() throws Exception {
        register("+44 7911 123456", null);

        login("+447911123456", "Wr0ng!Pass")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        login("+447911654321", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void accountLocksAfterFiveFailures() throws Exception {
        register("+1 415 555 2671", null);
        for (int i = 0; i < 5; i++) {
            login("+14155552671", "Wr0ng!Pass").andExpect(status().isUnauthorized());
        }
        login("+14155552671", PASSWORD)
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"))
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void validationErrorsAreReportedPerField() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"\",\"phone\":\"+919812345678\",\"password\":\"weak\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors.fullName").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void duplicatePhoneIsRejected() throws Exception {
        register("+91 91234 56789", null);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson("+919123456789", null)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PHONE_ALREADY_REGISTERED"));
    }

    @Test
    void homeReturnsDataForTokenOwner() throws Exception {
        register("+91 99887 76655", null);
        String body = login("+919988776655", PASSWORD).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = body.replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/v1/home").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Test User"))
                .andExpect(jsonPath("$.currency").value("INR"))
                .andExpect(jsonPath("$.safeToSpend").doesNotExist()) // new account: no income set yet
                .andExpect(jsonPath("$.gettingStarted").exists())
                .andExpect(jsonPath("$.transactions").isArray());
        mockMvc.perform(get("/api/v1/home")).andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/activity").param("tz", "Asia/Kolkata").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("Asia/Kolkata"))
                .andExpect(jsonPath("$.spendingOverTime.granularity").value("DAY"))
                .andExpect(jsonPath("$.transactions.page").value(0));
        mockMvc.perform(get("/api/v1/activity").param("from", "2020-01-01").param("to", "2021-06-01")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_DATE_RANGE"));
        mockMvc.perform(get("/api/v1/activity").param("size", "500").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/activity").param("category", "NOPE").header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void protectedEndpointsRequireToken() throws Exception {
        mockMvc.perform(get("/api/v1/anything")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/anything").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized());
    }

    private void register(String phone, String email) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson(phone, email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    private org.springframework.test.web.servlet.ResultActions login(String phone, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}"));
    }

    private static String registerJson(String phone, String email) {
        String emailJson = email == null ? "null" : "\"" + email + "\"";
        return "{\"fullName\":\"Test User\",\"phone\":\"" + phone + "\",\"email\":" + emailJson
                + ",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}";
    }
}
