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

import java.time.LocalDate;
import java.time.ZoneId;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Goals against real PostgreSQL: CRUD, money rules, and isolation between users. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class GoalControllerIntegrationTest {

    private static final String TZ = "Asia/Kolkata";
    private static final String PASSWORD = "Str0ng!Pass";

    @Autowired
    private MockMvc mockMvc;

    @Test
    void createContributeCompleteAndDelete() throws Exception {
        String token = registerAndLogin("+91 90000 11111");
        String deadline = LocalDate.now(ZoneId.of(TZ)).plusMonths(3).toString();

        String id = json(createGoal(token, "Investment fund", "INVESTMENT", "40000", deadline, "1000")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.savedAmount").value("1000.00"))
                .andExpect(jsonPath("$.monthsLeft").value(3))
                .andExpect(jsonPath("$.monthlyNeeded").value("13000.00")), "id");

        contribute(token, id, "ADD", "39001").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AMOUNT_EXCEEDS_REMAINING"));
        contribute(token, id, "WITHDRAW", "1000.01").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_GOAL_BALANCE"));
        contribute(token, id, "ADD", "39000").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(get("/api/v1/goals").param("tz", TZ).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed[0].id").value(id))
                .andExpect(jsonPath("$.goals.length()").value(0))
                .andExpect(jsonPath("$.summary.status").value("NO_GOALS"))
                .andExpect(jsonPath("$.summary.monthlyIncome").doesNotExist()); // not set yet for a new account

        mockMvc.perform(delete("/api/v1/goals/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete("/api/v1/goals/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
    }

    @Test
    void usersCannotSeeOrChangeEachOthersGoals() throws Exception {
        String owner = registerAndLogin("+91 90000 22222");
        String other = registerAndLogin("+91 90000 33333");
        String deadline = LocalDate.now(ZoneId.of(TZ)).plusMonths(1).toString();
        String id = json(createGoal(owner, "Trip", "TRIP", "30000", deadline, null).andExpect(status().isCreated()), "id");

        mockMvc.perform(get("/api/v1/goals").param("tz", TZ).header("Authorization", bearer(other)))
                .andExpect(jsonPath("$.goals.length()").value(0));
        mockMvc.perform(put("/api/v1/goals/" + id).header("Authorization", bearer(other))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(goalJson("Hacked", "TRIP", "100", deadline, null, false)))
                .andExpect(status().isNotFound());
        contribute(other, id, "WITHDRAW", "1").andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/goals/" + id).header("Authorization", bearer(other)))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/v1/goals/" + id).param("tz", TZ).header("Authorization", bearer(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(goalJson("Goa trip", "TRIP", "35000", deadline, "With friends", false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Goa trip"))
                .andExpect(jsonPath("$.note").value("With friends"));
    }

    @Test
    void validationErrors() throws Exception {
        String token = registerAndLogin("+91 90000 44444");
        String past = LocalDate.now(ZoneId.of(TZ)).minusDays(1).toString();
        String future = LocalDate.now(ZoneId.of(TZ)).plusMonths(1).toString();

        createGoal(token, "", "TRIP", "50", future, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.targetAmount").exists());
        createGoal(token, "Trip", "TRIP", "1000", past, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_DEADLINE"));
        createGoal(token, "Trip", "TRIP", "1000.123", future, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.targetAmount").exists());
        mockMvc.perform(get("/api/v1/goals")).andExpect(status().isUnauthorized());
    }

    private ResultActions createGoal(String token, String name, String type, String target, String deadline, String starting) throws Exception {
        return mockMvc.perform(post("/api/v1/goals").param("tz", TZ).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(goalJson(name, type, target, deadline, starting, true)));
    }

    private ResultActions contribute(String token, String id, String type, String amount) throws Exception {
        return mockMvc.perform(post("/api/v1/goals/" + id + "/contributions").param("tz", TZ).header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"type\":\"" + type + "\",\"amount\":\"" + amount + "\"}"));
    }

    private static String goalJson(String name, String type, String target, String deadline, String extra, boolean create) {
        String extraField = create
                ? (extra == null ? "" : ",\"startingAmount\":\"" + extra + "\"")
                : (extra == null ? "" : ",\"note\":\"" + extra + "\"");
        return "{\"name\":\"" + name + "\",\"type\":\"" + type + "\",\"targetAmount\":\"" + target
                + "\",\"deadline\":\"" + deadline + "\"" + extraField + "}";
    }

    private String registerAndLogin(String phone) throws Exception {
        mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Goal User\",\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\",\"acceptedTerms\":true}"))
                .andExpect(status().isCreated());
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"" + phone + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"accessToken\":\"([^\"]+)\".*", "$1");
    }

    private static String json(ResultActions result, String field) throws Exception {
        String body = result.andReturn().getResponse().getContentAsString();
        return body.replaceAll(".*\"" + field + "\":\"([^\"]+)\".*", "$1");
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
