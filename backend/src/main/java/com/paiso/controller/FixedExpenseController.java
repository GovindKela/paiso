package com.paiso.controller;

import com.paiso.dto.request.FixedExpenseRequest;
import com.paiso.dto.response.FixedExpenseResponse;
import com.paiso.service.FixedExpenseService;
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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/fixed-expenses")
public class FixedExpenseController {

    private final FixedExpenseService service;

    public FixedExpenseController(FixedExpenseService service) {
        this.service = service;
    }

    @GetMapping
    public List<FixedExpenseResponse> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) @Size(max = 64) String tz) {
        return service.list(userId(jwt), tz);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FixedExpenseResponse create(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) @Size(max = 64) String tz,
                                       @Valid @RequestBody FixedExpenseRequest request) {
        return service.create(userId(jwt), request, tz);
    }

    @PutMapping("/{id}")
    public FixedExpenseResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                       @RequestParam(required = false) @Size(max = 64) String tz,
                                       @Valid @RequestBody FixedExpenseRequest request) {
        return service.update(userId(jwt), id, request, tz);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        service.delete(userId(jwt), id);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
