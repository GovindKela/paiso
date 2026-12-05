package com.paiso.service;

import com.paiso.dto.request.ChangePasswordRequest;
import com.paiso.dto.request.DeleteAccountRequest;
import com.paiso.entity.User;
import com.paiso.exception.InvalidRequestException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.repository.RefreshTokenRepository;
import com.paiso.repository.UserRepository;
import com.paiso.util.TokenUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.UUID;

/**
 * Password-protected account actions. A wrong password here is a 400 (not 401), so the client
 * doesn't mistake it for an expired session and log the user out.
 */
@Service
public class AccountService {

    private static final Logger log = LoggerFactory.getLogger(AccountService.class);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public AccountService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository,
                          PasswordEncoder passwordEncoder, Clock clock) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    /** Changes the password and signs out every other device; the current session stays. */
    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request, String currentRefreshToken) {
        User user = findUser(userId);
        requirePassword(user, request.currentPassword());
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new InvalidRequestException("SAME_PASSWORD", "Choose a password different from your current one.");
        }
        user.changePasswordHash(passwordEncoder.encode(request.newPassword()));
        int revoked = logOutOtherDevices(userId, currentRefreshToken);
        log.info("Password changed: id={}, other sessions revoked={}", userId, revoked);
    }

    /** @return how many sessions were revoked */
    @Transactional
    public int logOutOtherDevices(UUID userId, String currentRefreshToken) {
        String keepHash = currentRefreshToken == null || currentRefreshToken.isBlank() ? null : TokenUtils.sha256Hex(currentRefreshToken);
        return refreshTokenRepository.revokeAllActiveForUserExcept(userId, keepHash, clock.instant());
    }

    /** Deletes the user; goals, contributions, sessions and photo go with it (ON DELETE CASCADE). */
    @Transactional
    public void deleteAccount(UUID userId, DeleteAccountRequest request) {
        User user = findUser(userId);
        requirePassword(user, request.password());
        userRepository.delete(user);
        log.info("Account deleted: id={}", userId);
    }

    private void requirePassword(User user, String password) {
        // BCrypt reads at most 72 bytes; longer input is simply wrong rather than an error.
        boolean tooLong = password.getBytes(StandardCharsets.UTF_8).length > 72;
        if (tooLong || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new InvalidRequestException("WRONG_PASSWORD", "That password isn't right.");
        }
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId).orElseThrow(InvalidTokenException::new);
    }
}
