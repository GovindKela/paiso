package com.paiso.repository;

import com.paiso.entity.RefreshToken;
import com.paiso.entity.enums.RevocationReason;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    /** Row-locks the token so two concurrent refreshes can't both rotate it. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshToken> findForUpdateByTokenHash(String tokenHash);

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("""
            update RefreshToken t set t.revokedAt = :now, t.revokedReason = :reason
            where t.user.id = :userId and t.revokedAt is null
            """)
    int revokeAllActiveForUser(@Param("userId") UUID userId, @Param("now") Instant now, @Param("reason") RevocationReason reason);

    /** Revokes every active session of the user except the one with {@code keepHash} (null = keep none). */
    @Modifying
    @Query("""
            update RefreshToken t set t.revokedAt = :now, t.revokedReason = com.paiso.entity.enums.RevocationReason.SIGNED_OUT_ELSEWHERE
            where t.user.id = :userId and t.revokedAt is null and (:keepHash is null or t.tokenHash <> :keepHash)
            """)
    int revokeAllActiveForUserExcept(@Param("userId") UUID userId, @Param("keepHash") String keepHash, @Param("now") Instant now);
}
