package com.paiso.service;

import com.paiso.MutableClock;
import com.paiso.config.SecurityProperties;
import com.paiso.dto.request.LoginRequest;
import com.paiso.dto.request.RegisterRequest;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceTest {

    private static final String PHONE = "+919876543210";
    private static final String PASSWORD = "Str0ng!Pass";

    private final UserRepository userRepository = mock(UserRepository.class);
    private final RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
    private final JwtService jwtService = mock(JwtService.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private final MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
    private final SecurityProperties properties = new SecurityProperties(
            new SecurityProperties.Jwt("unused", "paiso", Duration.ofMinutes(15)),
            new SecurityProperties.RefreshToken(Duration.ofDays(7)),
            new SecurityProperties.Login(5, Duration.ofMinutes(15)),
            new SecurityProperties.RateLimit(10, Duration.ofMinutes(1)));

    private AuthService authService;
    private User user;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, refreshTokenRepository, passwordEncoder, jwtService,
                new UserMapper(), new PhoneNumberNormalizer(), properties, clock);
        user = new User("Asha", PHONE, null, passwordEncoder.encode(PASSWORD));
        when(jwtService.issueAccessToken(any(), any())).thenReturn("access-token");
        when(jwtService.accessTokenTtl()).thenReturn(Duration.ofMinutes(15));
    }

    @Test
    void loginSucceedsAndStoresOnlyRefreshTokenHash() {
        when(userRepository.findForUpdateByPhone(PHONE)).thenReturn(Optional.of(user));

        AuthResult result = authService.login(new LoginRequest("+91 98765 43210", PASSWORD));

        assertThat(result.response().accessToken()).isEqualTo("access-token");
        assertThat(result.response().user().phone()).isEqualTo(PHONE);
        verify(refreshTokenRepository).save(org.mockito.ArgumentMatchers.argThat(
                t -> t.getTokenHash().equals(TokenUtils.sha256Hex(result.refreshToken()))));
    }

    @Test
    void loginWithUnknownPhoneGivesGenericError() {
        when(userRepository.findForUpdateByPhone(PHONE)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest(PHONE, PASSWORD)))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void locksAccountAfterFiveWrongPasswordsThenUnlocksAfterLockout() {
        when(userRepository.findForUpdateByPhone(PHONE)).thenReturn(Optional.of(user));
        LoginRequest wrong = new LoginRequest(PHONE, "Wr0ng!Pass");

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> authService.login(wrong)).isInstanceOf(InvalidCredentialsException.class);
        }
        // Even the correct password is refused while locked.
        assertThatThrownBy(() -> authService.login(new LoginRequest(PHONE, PASSWORD)))
                .isInstanceOf(AccountLockedException.class);

        clock.advance(Duration.ofMinutes(15));
        assertThat(authService.login(new LoginRequest(PHONE, PASSWORD)).response().accessToken()).isNotBlank();
        assertThat(user.getFailedLoginAttempts()).isZero();
    }

    @Test
    void passwordLongerThanBcryptLimitNeverMatches() {
        when(userRepository.findForUpdateByPhone(PHONE)).thenReturn(Optional.of(user));
        String tooLong = PASSWORD + "é".repeat(40); // < 72 chars but > 72 bytes

        assertThatThrownBy(() -> authService.login(new LoginRequest(PHONE, tooLong)))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void reusingRevokedRefreshTokenRevokesAllSessions() {
        RefreshToken token = new RefreshToken(user, TokenUtils.sha256Hex("old"), clock.instant(), clock.instant().plus(Duration.ofDays(7)));
        token.revoke(clock.instant(), RevocationReason.ROTATED);
        when(refreshTokenRepository.findForUpdateByTokenHash(TokenUtils.sha256Hex("old"))).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> authService.refresh("old")).isInstanceOf(InvalidTokenException.class);
        verify(refreshTokenRepository).revokeAllActiveForUser(any(), eq(clock.instant()), eq(RevocationReason.REUSE_DETECTED));
    }

    @Test
    void signedOutTokenIsRefusedWithoutRevokingOtherSessions() {
        RefreshToken token = new RefreshToken(user, TokenUtils.sha256Hex("old"), clock.instant(), clock.instant().plus(Duration.ofDays(7)));
        token.revoke(clock.instant(), RevocationReason.SIGNED_OUT_ELSEWHERE);
        when(refreshTokenRepository.findForUpdateByTokenHash(TokenUtils.sha256Hex("old"))).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> authService.refresh("old")).isInstanceOf(InvalidTokenException.class);
        verify(refreshTokenRepository, never()).revokeAllActiveForUser(any(), any(), any());
    }

    @Test
    void refreshRotatesToken() {
        RefreshToken token = new RefreshToken(user, TokenUtils.sha256Hex("current"), clock.instant(), clock.instant().plus(Duration.ofDays(7)));
        when(refreshTokenRepository.findForUpdateByTokenHash(TokenUtils.sha256Hex("current"))).thenReturn(Optional.of(token));

        AuthResult result = authService.refresh("current");

        assertThat(token.isRevoked()).isTrue();
        assertThat(result.refreshToken()).isNotEqualTo("current");
    }

    @Test
    void expiredRefreshTokenIsRejected() {
        RefreshToken token = new RefreshToken(user, TokenUtils.sha256Hex("t"), clock.instant(), clock.instant().plus(Duration.ofDays(7)));
        when(refreshTokenRepository.findForUpdateByTokenHash(TokenUtils.sha256Hex("t"))).thenReturn(Optional.of(token));
        clock.advance(Duration.ofDays(7));

        assertThatThrownBy(() -> authService.refresh("t")).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void registerRejectsInvalidPhoneAndDuplicates() {
        assertThatThrownBy(() -> authService.register(new RegisterRequest("Asha", "98765", null, PASSWORD, true)))
                .isInstanceOf(InvalidPhoneNumberException.class);

        when(userRepository.existsByPhone(PHONE)).thenReturn(true);
        assertThatThrownBy(() -> authService.register(new RegisterRequest("Asha", PHONE, null, PASSWORD, true)))
                .isInstanceOf(ResourceConflictException.class);
        verify(userRepository, never()).save(any());
    }
}
