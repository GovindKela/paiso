package com.paiso.controller;

import com.paiso.dto.request.UpdateAboutRequest;
import com.paiso.dto.request.UpdateMoneySettingsRequest;
import com.paiso.dto.request.UpdateProfileRequest;
import com.paiso.dto.response.ProfileResponse;
import com.paiso.entity.UserPhoto;
import com.paiso.entity.enums.SafeToSpendPeriod;
import com.paiso.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.UUID;

/** The signed-in user's own profile; there is no way to address another user's profile. */
@RestController
@RequestMapping("/api/v1/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ProfileResponse get(@AuthenticationPrincipal Jwt jwt) {
        return profileService.get(userId(jwt));
    }

    @PutMapping
    public ProfileResponse updateDetails(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfileRequest request) {
        return profileService.updateDetails(userId(jwt), request);
    }

    @PutMapping("/about")
    public ProfileResponse updateAbout(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateAboutRequest request) {
        return profileService.updateAbout(userId(jwt), request);
    }

    /** Home's Monthly / Weekly / Daily choice, remembered on the account. */
    @PutMapping("/safe-to-spend-period")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateSafeToSpendPeriod(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SafeToSpendPeriodRequest request) {
        profileService.updateSafeToSpendPeriod(userId(jwt), request.period());
    }

    public record SafeToSpendPeriodRequest(@jakarta.validation.constraints.NotNull(message = "Choose a period") SafeToSpendPeriod period) {
    }

    @PutMapping("/money")
    public ProfileResponse updateMoney(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateMoneySettingsRequest request) {
        return profileService.updateMoneySettings(userId(jwt), request);
    }

    @PutMapping(path = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadPhoto(@AuthenticationPrincipal Jwt jwt, @RequestParam("photo") MultipartFile photo) {
        return profileService.uploadPhoto(userId(jwt), photo);
    }

    /** Private, short-lived browser cache; the client adds ?v=photoVersion so a new photo is a new URL. */
    @GetMapping("/photo")
    public ResponseEntity<byte[]> photo(@AuthenticationPrincipal Jwt jwt) {
        UserPhoto photo = profileService.getPhoto(userId(jwt));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.getContentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(photo.getData());
    }

    @DeleteMapping("/photo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(@AuthenticationPrincipal Jwt jwt) {
        profileService.deletePhoto(userId(jwt));
    }

    private static UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
