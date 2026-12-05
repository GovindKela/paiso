package com.paiso.controller;

import com.paiso.dto.request.SmsImportRequest;
import com.paiso.dto.request.SmsImportSettingsRequest;
import com.paiso.dto.response.SmsImportResponses;
import com.paiso.service.SmsImportService;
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
import java.util.Map;
import java.util.UUID;

/** Bank-SMS import: the phone uploads parsed transactions; the web and app show settings and the review list. */
@RestController
@RequestMapping("/api/v1/imports")
public class ImportController {

    private final SmsImportService service;

    public ImportController(SmsImportService service) {
        this.service = service;
    }

    @GetMapping("/sms/settings")
    public SmsImportResponses.Settings settings(@AuthenticationPrincipal Jwt jwt) {
        return service.settings(userId(jwt));
    }

    @PutMapping("/sms/settings")
    public SmsImportResponses.Settings updateSettings(@AuthenticationPrincipal Jwt jwt,
                                                      @RequestParam(required = false) @Size(max = 64) String tz,
                                                      @Valid @RequestBody SmsImportSettingsRequest request) {
        return service.updateSettings(userId(jwt), request, tz);
    }

    /** Idempotent: re-sending the same items (same externalRef) never creates duplicates. */
    @PostMapping("/sms")
    public SmsImportResponses.ImportResult importSms(@AuthenticationPrincipal Jwt jwt,
                                                     @RequestParam(required = false) @Size(max = 64) String tz,
                                                     @Valid @RequestBody SmsImportRequest request) {
        return service.importBatch(userId(jwt), request, tz);
    }

    @DeleteMapping("/sms/data")
    public Map<String, Integer> deleteImported(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("deleted", service.deleteImportedData(userId(jwt)));
    }

    @GetMapping("/review")
    public List<SmsImportResponses.ReviewItem> review(@AuthenticationPrincipal Jwt jwt) {
        return service.reviewList(userId(jwt));
    }

    @PostMapping("/review/{transactionId}/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID transactionId) {
        service.confirm(userId(jwt), transactionId);
    }

    @PostMapping("/review/{transactionId}/merge")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void merge(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID transactionId) {
        service.mergeIntoManual(userId(jwt), transactionId);
    }

    @DeleteMapping("/review/{transactionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void discard(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID transactionId) {
        service.discard(userId(jwt), transactionId);
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
