package com.paiso.service;

import com.paiso.config.SecurityProperties;
import com.paiso.dto.request.LoginRequest;
import com.paiso.dto.request.RegisterRequest;
import com.paiso.dto.response.AuthResponse;
import com.paiso.dto.response.UserResponse;
import com.paiso.entity.RefreshToken;
import com.paiso.entity.User;
import com.paiso.entity.enums.RevocationReason;
import com.paiso.exception.AccountLockedException;
import com.paiso.exception.InvalidCredentialsException;
import com.paiso.exception.InvalidPhoneNumberException;
import com.paiso.exception.InvalidTokenException;
import com.paiso.exception.ResourceConflictException;
import com.paiso.mapper.UserMapper;
import com.paiso.repository.RefreshTokenRepository;
import com.paiso.repository.UserRepository;
import com.paiso.security.JwtService;
import com.paiso.util.PhoneNumberNormalizer;
import com.paiso.util.TokenUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final PhoneNumberNormalizer phoneNormalizer;
    private final SecurityProperties properties;
    private final Clock clock;
    /** Compared against when the phone is unknown, so response time doesn't reveal which numbers exist. */
    private final String dummyPasswordHash;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       UserMapper userMapper,
                       PhoneNumberNormalizer phoneNormalizer,
                       SecurityProperties properties,
                       Clock clock) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.phoneNormalizer = phoneNormalizer;
        this.properties = properties;
        this.clock = clock;
        this.dummyPasswordHash = passwordEncoder.encode(TokenUtils.generateOpaqueToken());
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String phone = phoneNormalizer.toE164(request.phone()).orElseThrow(InvalidPhoneNumberException::new);
        String email = normalizeEmail(request.email());

        if (userRepository.existsByPhone(phone)) {
            throw new ResourceConflictException("PHONE_ALREADY_REGISTERED", "This phone number is already registered.");
        }
        if (email != null && userRepository.existsByEmail(email)) {
            throw new ResourceConflictException("EMAIL_ALREADY_REGISTERED", "This email is already registered.");
        }

        User newUser = new User(request.fullName().strip(), phone, email, passwordEncoder.encode(request.password()));
        newUser.acceptTerms(clock.instant());
        User user = userRepository.save(newUser);
        log.info("User registered: id={}", user.getId());
        return userMapper.toResponse(user);
    }

    /** Failed attempts must be persisted even though we throw, hence noRollbackFor. */
    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public AuthResult login(LoginRequest request) {
        Optional<User> found = phoneNormalizer.toE164(request.phone()).flatMap(userRepository::findForUpdateByPhone);
        if (found.isEmpty()) {
            passwordMatches(request.password(), dummyPasswordHash);
            throw new InvalidCredentialsException();
        }

        User user = found.get();
        Instant now = clock.instant();
        if (user.isLockedAt(now)) {
            throw new AccountLockedException(Duration.between(now, user.getLockedUntil()).toSeconds());
        }
        if (!passwordMatches(request.password(), user.getPasswordHash())) {
            user.recordFailedLogin(now, properties.login().maxFailedAttempts(), properties.login().lockoutDuration());
            if (user.isLockedAt(now)) {
                log.warn("Account locked after repeated failed logins: id={}", user.getId());
            }
            throw new InvalidCredentialsException();
        }

        user.resetFailedLogins();
        log.info("User logged in: id={}", user.getId());
        return issueTokens(user, now);
    }

    /**
     * Rotates the refresh token: the presented one is revoked and a new one issued.
     * Presenting a token that was already rotated means it was copied, so every session of that user
     * is revoked. A token ended for another reason (logged out, signed out elsewhere) is just refused.
     */
    @Transactional(noRollbackFor = InvalidTokenException.class)
    public AuthResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidTokenException();
        }
        RefreshToken token = refreshTokenRepository.findForUpdateByTokenHash(TokenUtils.sha256Hex(rawRefreshToken))
                .orElseThrow(InvalidTokenException::new);
        Instant now = clock.instant();

        if (token.wasRotated()) {
            int revoked = refreshTokenRepository.revokeAllActiveForUser(token.getUser().getId(), now, RevocationReason.REUSE_DETECTED);
            log.warn("Refresh token reuse detected; revoked {} session(s) for user id={}", revoked, token.getUser().getId());
            throw new InvalidTokenException();
        }
        if (token.isExpiredAt(now)) {
            throw new InvalidTokenException();
        }

        if (token.isRevoked()) {
            throw new InvalidTokenException();
        }
        token.revoke(now, RevocationReason.ROTATED);
        return issueTokens(token.getUser(), now);
    }

    /** Idempotent: unknown or already-revoked tokens are ignored. */
    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(TokenUtils.sha256Hex(rawRefreshToken))
                .ifPresent(token -> token.revoke(clock.instant(), RevocationReason.LOGGED_OUT));
    }

    private AuthResult issueTokens(User user, Instant now) {
        String accessToken = jwtService.issueAccessToken(user, now);
        String refreshToken = TokenUtils.generateOpaqueToken();
        refreshTokenRepository.save(new RefreshToken(
                user, TokenUtils.sha256Hex(refreshToken), now, now.plus(properties.refreshToken().ttl())));

        AuthResponse body = AuthResponse.bearer(
                accessToken, jwtService.accessTokenTtl().toSeconds(), userMapper.toResponse(user));
        return new AuthResult(body, refreshToken);
    }

    /** BCrypt only reads the first 72 bytes; longer input is rejected rather than silently truncated. */
    private boolean passwordMatches(String rawPassword, String hash) {
        if (rawPassword.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            return false;
        }
        return passwordEncoder.matches(rawPassword, hash);
    }

    private static String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.strip().toLowerCase(Locale.ROOT);
    }
}
