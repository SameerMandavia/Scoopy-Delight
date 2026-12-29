package com.scoopydelight.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {
    @Query("select t.familyId from RefreshToken t where t.tokenHash = :tokenHash")
    Optional<UUID> familyOf(String tokenHash);

    /** Refreshes and log-outs of one login wait for each other until the transaction ends. Take this lock before reading the token. */
    @Query(value = "select 1 from pg_advisory_xact_lock(hashtextextended(cast(:familyId as text), 0))", nativeQuery = true)
    int lockFamily(UUID familyId);

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    boolean existsByFamilyIdAndRevokedAtIsNull(UUID familyId);

    @Modifying
    @Query("delete from RefreshToken t where t.user = :user and t.expiresAt < :now")
    void deleteExpired(User user, Instant now);

    @Modifying
    @Query("update RefreshToken t set t.revokedAt = :now where t.familyId = :familyId and t.revokedAt is null")
    void revokeFamily(UUID familyId, Instant now);

    @Modifying
    @Query("update RefreshToken t set t.revokedAt = :now where t.user.id = :user and t.revokedAt is null")
    void revokeAll(UUID user, Instant now);
}
