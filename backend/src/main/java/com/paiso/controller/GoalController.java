package com.paiso.controller;

import com.paiso.dto.request.ContributionRequest;
import com.paiso.dto.request.CreateGoalRequest;
import com.paiso.dto.request.UpdateGoalRequest;
import com.paiso.dto.response.GoalResponse;
import com.paiso.dto.response.GoalsOverviewResponse;
import com.paiso.service.GoalService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** The owner is always the JWT subject; goal ids from the URL are only looked up within that user's goals. */
@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public GoalsOverviewResponse overview(@AuthenticationPrincipal Jwt jwt,
                                          @RequestParam(required = false) @Size(max = 64) String tz) {
        return goalService.overview(userId(jwt), tz);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@AuthenticationPrincipal Jwt jwt,
                               @RequestParam(required = false) @Size(max = 64) String tz,
                               @Valid @RequestBody CreateGoalRequest request) {
        return goalService.create(userId(jwt), request, tz);
    }

    @PutMapping("/{goalId}")
    public GoalResponse update(@AuthenticationPrincipal Jwt jwt,
                               @PathVariable UUID goalId,
                               @RequestParam(required = false) @Size(max = 64) String tz,
                               @Valid @RequestBody UpdateGoalRequest request) {
        return goalService.update(userId(jwt), goalId, request, tz);
    }

    @DeleteMapping("/{goalId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID goalId) {
        goalService.delete(userId(jwt), goalId);
    }

    @PostMapping("/{goalId}/contributions")
    public GoalResponse contribute(@AuthenticationPrincipal Jwt jwt,
                                   @PathVariable UUID goalId,
                                   @RequestParam(required = false) @Size(max = 64) String tz,
                                   @Valid @RequestBody ContributionRequest request) {
        return goalService.contribute(userId(jwt), goalId, request, tz);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
