package com.paiso.service;

import com.paiso.dto.request.UpdateAboutRequest;
import com.paiso.dto.request.UpdateMoneySettingsRequest;
import com.paiso.dto.request.UpdateProfileRequest;
import com.paiso.dto.response.ProfileResponse;
import com.paiso.entity.User;
import com.paiso.entity.UserPhoto;
import com.paiso.entity.enums.IncomeSource;
import com.paiso.entity.enums.Purpose;
import com.paiso.entity.enums.SafeToSpendPeriod;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.NotFoundException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.repository.UserPhotoRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.ProfilePhotoProcessor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class ProfileService {

    static final long MAX_PHOTO_BYTES = 2L * 1024 * 1024;

    private final UserRepository userRepository;
    private final UserPhotoRepository photoRepository;
    private final ProfilePhotoProcessor photoProcessor;
    private final Clock clock;

    public ProfileService(UserRepository userRepository, UserPhotoRepository photoRepository,
                          ProfilePhotoProcessor photoProcessor, Clock clock) {
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.photoProcessor = photoProcessor;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ProfileResponse get(UUID userId) {
        return toResponse(findUser(userId));
    }

    @Transactional
    public ProfileResponse updateDetails(UUID userId, UpdateProfileRequest request) {
        User user = findUser(userId);
        String email = request.email() == null || request.email().isBlank() ? null : request.email().strip().toLowerCase(Locale.ROOT);
        if (email != null && userRepository.existsByEmailAndIdNot(email, userId)) {
            throw new ResourceConflictException("EMAIL_ALREADY_REGISTERED", "This email is already used by another account.");
        }
        user.updateDetails(request.fullName().strip(), email);
        return toResponse(user);
    }

    /** Age group, purposes and income sources. "No income right now" can't be combined with real sources. */
    @Transactional
    public ProfileResponse updateAbout(UUID userId, UpdateAboutRequest request) {
        User user = findUser(userId);
        Set<Purpose> purposes = request.purposes() == null ? Set.of() : request.purposes();
        Set<IncomeSource> sources = request.incomeSources() == null ? Set.of() : request.incomeSources();
        if (sources.contains(IncomeSource.NONE) && sources.size() > 1) {
            throw new InvalidRequestException("INVALID_INCOME_SOURCES", "'No income right now' can't be combined with other sources.");
        }
        user.updateAbout(request.ageGroup(), purposes, sources);
        return toResponse(user);
    }

    @Transactional
    public void updateSafeToSpendPeriod(UUID userId, SafeToSpendPeriod period) {
        findUser(userId).setSafeToSpendPeriod(period);
    }

    /** Everything sign-up asks has an answer. Drives the "Complete your profile" prompt. */
    public static boolean isProfileComplete(User user) {
        return user.getAgeGroup() != null && !user.getPurposes().isEmpty()
                && !user.getIncomeSources().isEmpty() && user.getMonthlyIncome() != null;
    }

    @Transactional
    public ProfileResponse updateMoneySettings(UUID userId, UpdateMoneySettingsRequest request) {
        User user = findUser(userId);
        // @Digits already limits to 2 decimals; normalise "0" / "45000.5" to "0.00" / "45000.50".
        user.updateMoneySettings(request.monthlyIncome().setScale(2, RoundingMode.UNNECESSARY), request.currency());
        return toResponse(user);
    }

    @Transactional
    public ProfileResponse uploadPhoto(UUID userId, MultipartFile file) {
        User user = findUser(userId);
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("UNSUPPORTED_PHOTO", "Choose an image to upload.");
        }
        if (file.getSize() > MAX_PHOTO_BYTES) {
            throw new InvalidRequestException("PHOTO_TOO_LARGE", "Photos can be at most 2 MB.");
        }
        byte[] avatar;
        try {
            avatar = photoProcessor.toAvatarJpeg(file.getBytes());
        } catch (IOException e) {
            throw new InvalidRequestException("UNSUPPORTED_PHOTO", "Couldn't read that image. Try another one.");
        }

        Instant now = clock.instant();
        UserPhoto photo = photoRepository.findById(userId).orElseGet(() -> new UserPhoto(userId));
        photo.replace(ProfilePhotoProcessor.OUTPUT_CONTENT_TYPE, avatar, now);
        photoRepository.save(photo);
        user.setPhotoUpdatedAt(now);
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public UserPhoto getPhoto(UUID userId) {
        return photoRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("PHOTO_NOT_FOUND", "No profile photo."));
    }

    @Transactional
    public void deletePhoto(UUID userId) {
        User user = findUser(userId);
        photoRepository.deleteById(userId);
        user.setPhotoUpdatedAt(null);
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
    }

    private static ProfileResponse toResponse(User user) {
        Long photoVersion = user.getPhotoUpdatedAt() == null ? null : user.getPhotoUpdatedAt().toEpochMilli();
        return new ProfileResponse(user.getId(), user.getFullName(), user.getPhone(), user.getEmail(), false,
                user.getMonthlyIncome(), user.getCurrency(), photoVersion, user.getAgeGroup(),
                Set.copyOf(user.getPurposes()), Set.copyOf(user.getIncomeSources()), isProfileComplete(user), user.getCreatedAt());
    }
}
