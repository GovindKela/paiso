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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Profile, photo, password and account deletion against real PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class ProfileIntegrationTest {

    private static final String PASSWORD = "Str0ng!Pass";
    private static final String NEW_PASSWORD = "N3w!Passw0rd";

    @Autowired
    private MockMvc mockMvc;

    private record Session(String token, Cookie refresh) {
    }

    @Test
    void detailsAndIncomeCanBeUpdatedAndIncomeDrivesHome() throws Exception {
        Session s = registerAndLogin("+91 91111 00001", PASSWORD);

        mockMvc.perform(get("/api/v1/profile").header("Authorization", bearer(s)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.monthlyIncome").doesNotExist()) // new accounts start without an income
                .andExpect(jsonPath("$.currency").value("INR"))
                .andExpect(jsonPath("$.photoVersion").doesNotExist())
                .andExpect(jsonPath("$.emailVerified").value(false));

        mockMvc.perform(put("/api/v1/profile").header("Authorization", bearer(s)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"  Asha R  \",\"email\":\"Asha.R@Example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Asha R"))
                .andExpect(jsonPath("$.email").value("asha.r@example.com"))
                .andExpect(jsonPath("$.phone").value("+919111100001"));

        mockMvc.perform(put("/api/v1/profile/money").header("Authorization", bearer(s)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyIncome\":\"0\",\"currency\":\"INR\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.monthlyIncome").value("0.00"));
        mockMvc.perform(get("/api/v1/home").param("tz", "Asia/Kolkata").header("Authorization", bearer(s)))
                .andExpect(jsonPath("$.safeToSpend.month.limit").value("0.00"));

        mockMvc.perform(put("/api/v1/profile/money").header("Authorization", bearer(s)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyIncome\":\"-1\",\"currency\":\"USD\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.monthlyIncome").exists())
                .andExpect(jsonPath("$.errors.currency").exists());
    }

    @Test
    void emailMustBeUniqueAcrossAccounts() throws Exception {
        Session first = registerAndLogin("+91 91111 00002", PASSWORD);
        Session second = registerAndLogin("+91 91111 00003", PASSWORD);
        updateEmail(first, "taken@example.com").andExpect(status().isOk());

        updateEmail(second, "TAKEN@example.com").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));
        updateEmail(first, "taken@example.com").andExpect(status().isOk()); // keeping your own email is fine
    }

    @Test
    void photoUploadServeAndDelete() throws Exception {
        Session s = registerAndLogin("+91 91111 00004", PASSWORD);

        mockMvc.perform(multipart("/api/v1/profile/photo").file(new MockMultipartFile("photo", "x.png", "image/png", png(500, 400)))
                        .with(r -> { r.setMethod("PUT"); return r; })
                        .header("Authorization", bearer(s)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.photoVersion").isNumber());

        mockMvc.perform(get("/api/v1/profile/photo").header("Authorization", bearer(s)))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(header().string("Cache-Control", containsString("private")));

        // A file claiming to be an image but isn't one is rejected by content, not by its declared type.
        mockMvc.perform(multipart("/api/v1/profile/photo").file(new MockMultipartFile("photo", "evil.png", "image/png", "<html>".getBytes()))
                        .with(r -> { r.setMethod("PUT"); return r; })
                        .header("Authorization", bearer(s)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_PHOTO"));

        mockMvc.perform(delete("/api/v1/profile/photo").header("Authorization", bearer(s))).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/profile/photo").header("Authorization", bearer(s))).andExpect(status().isNotFound());
    }

    @Test
    void changingPasswordKeepsThisDeviceAndSignsOutOthers() throws Exception {
        String phone = "+91 91111 00005";
        Session laptop = registerAndLogin(phone, PASSWORD);
        Session phoneSession = login(phone, PASSWORD);

        changePassword(laptop, "Wr0ng!Pass", NEW_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        changePassword(laptop, PASSWORD, PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("SAME_PASSWORD"));
        changePassword(laptop, PASSWORD, "weak").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.newPassword").exists());
        changePassword(laptop, PASSWORD, NEW_PASSWORD).andExpect(status().isNoContent());

        mockMvc.perform(post("/api/v1/auth/refresh").cookie(laptop.refresh())).andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(phoneSession.refresh())).andExpect(status().isUnauthorized());
        loginRequest(phone, PASSWORD).andExpect(status().isUnauthorized());
        loginRequest(phone, NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void logOutOtherDevices() throws Exception {
        String phone = "+91 91111 00006";
        Session a = registerAndLogin(phone, PASSWORD);
        Session b = login(phone, PASSWORD);

        mockMvc.perform(post("/api/v1/auth/sessions/logout-others").cookie(a.refresh()).header("Authorization", bearer(a)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revoked").value(1));
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(b.refresh())).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(a.refresh())).andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/sessions/logout-others")).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheAccountRemovesEverything() throws Exception {
        String phone = "+91 91111 00007";
        Session s = registerAndLogin(phone, PASSWORD);

        deleteAccount(s, PASSWORD, "delete").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.confirmation").exists());
        deleteAccount(s, "Wr0ng!Pass", "DELETE").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        deleteAccount(s, PASSWORD, "DELETE").andExpect(status().isNoContent())
                .andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));

        loginRequest(phone, PASSWORD).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(s.refresh())).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/profile").header("Authorization", bearer(s))).andExpect(status().isUnauthorized());
    }

    private org.springframework.test.web.servlet.ResultActions updateEmail(Session s, String email) throws Exception {
        return mockMvc.perform(put("/api/v1/profile").header("Authorization", bearer(s)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"fullName\":\"User\",\"email\":\"" + email + "\"}"));
    }

    private org.springframework.test.web.servlet.ResultActions changePassword(Session s, String current, String next) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/password").cookie(s.refresh()).header("Authorization", bearer(s))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}"));
    }

    private org.springframework.test.web.servlet.ResultActions deleteAccount(Session s, String password, String confirmation) throws Exception {
        return mockMvc.perform(delete("/api/v1/auth/account").header("Authorization", bearer(s))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"" + password + "\",\"confirmation\":\"" + confirmation + "\"}"));
    }

    private Session registerAndLogin(String phone, String password) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Profile User\",\"phone\":\"" + phone + "\",\"password\":\"" + password + "\",\"acceptedTerms\":true}"))
                .andExpect(status().isCreated());
        return login(phone, password);
    }

    private Session login(String phone, String password) throws Exception {
        MvcResult result = loginRequest(phone, password).andExpect(status().isOk()).andReturn();
        String token = result.getResponse().getContentAsString().replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");
        return new Session(token, result.getResponse().getCookie(RefreshTokenCookies.COOKIE_NAME));
    }

    private org.springframework.test.web.servlet.ResultActions loginRequest(String phone, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"" + phone + "\",\"password\":\"" + password + "\"}"));
    }

    private static byte[] png(int width, int height) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", out);
        return out.toByteArray();
    }

    private static String bearer(Session s) {
        return "Bearer " + s.token();
    }
}
