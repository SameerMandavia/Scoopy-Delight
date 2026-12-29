package com.scoopydelight.auth;

import com.scoopydelight.auth.AuthDtos.AuthResponse;
import com.scoopydelight.auth.AuthDtos.LoginRequest;
import com.scoopydelight.auth.AuthDtos.SignupRequest;
import com.scoopydelight.auth.AuthDtos.UserResponse;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    /** What the controller needs: the JSON body and the raw refresh token for the cookie. */
    public record Session(AuthResponse body, String refreshToken) {
    }

    private static final Duration GRACE = Duration.ofSeconds(30);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository users;
    private final RefreshTokenRepository tokens;
    private final PasswordEncoder encoder;
    private final JwtEncoder jwt;
    private final AppProperties props;
    private final String dummyHash;
    private final LoginThrottle throttle;

    AuthService(UserRepository users, RefreshTokenRepository tokens, PasswordEncoder encoder, JwtEncoder jwt, AppProperties props,
            LoginThrottle throttle) {
        this.throttle = throttle;
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
        this.jwt = jwt;
        this.props = props;
        this.dummyHash = encoder.encode("no-such-user");
    }

    public static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public Session signup(SignupRequest request) {
        return open(create(request, Role.CUSTOMER), UUID.randomUUID());
    }

    @Transactional
    public User create(SignupRequest request, Role role) {
        String email = normalise(request.email());
        if (users.existsByEmail(email)) {
            throw emailTaken();
        }
        try {
            return users.saveAndFlush(new User(request.name().trim(), email, encoder.encode(request.password()), role));
        } catch (DataIntegrityViolationException e) {
            throw emailTaken(); // two sign-ups at the same moment
        }
    }

    @Transactional
    public Session login(LoginRequest request, String address) {
        String email = normalise(request.email());
        throttle.attempt(email, address);
        User user = users.findByEmail(email).orElse(null);
        // always run BCrypt, so response time does not reveal whether the email exists
        boolean matches = encoder.matches(request.password(), user == null ? dummyHash : user.getPasswordHash());
        if (user == null || !matches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Incorrect email or password.");
        }
        throttle.succeeded(email, address);
        tokens.deleteExpired(user, Instant.now());
        return open(user, UUID.randomUUID());
    }

    /**
     * One use per refresh token. A used token that comes back later was probably copied: end that whole login.
     * Within {@link #GRACE} it is far more likely that the browser never got our answer (page reloaded, connection lost),
     * so it gets a new token, and the one that went missing stops working.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public Session refresh(String raw) {
        RefreshToken token = raw == null ? null : findLocked(sha256(raw)).orElse(null);
        Instant now = Instant.now();
        if (token == null) {
            throw expired();
        }
        if (token.isRevoked()) {
            // no live token left means this login was logged out or ended: then there is no second chance
            boolean lostAnswer = token.revokedAfter(now.minus(GRACE)) && tokens.existsByFamilyIdAndRevokedAtIsNull(token.getFamilyId());
            tokens.revokeFamily(token.getFamilyId(), now);
            if (!lostAnswer) {
                throw expired();
            }
        }
        if (token.getExpiresAt().isBefore(now)) {
            throw expired();
        }
        if (!token.isRevoked()) {
            token.revoke();
        }
        return open(token.getUser(), token.getFamilyId());
    }

    @Transactional
    public void logout(String raw) {
        if (raw != null) {
            findLocked(sha256(raw)).ifPresent(t -> tokens.revokeFamily(t.getFamilyId(), Instant.now()));
        }
    }

    /** Also ends every login of this account: whoever knew the old password is out. */
    @Transactional
    public void changePassword(UUID user, String password) {
        users.changePassword(user, encoder.encode(password));
        tokens.revokeAll(user, Instant.now());
    }

    @Transactional(readOnly = true)
    public UserResponse me(UUID id) {
        return users.findById(id).map(UserResponse::of).orElseThrow(AuthService::expired);
    }

    private Optional<RefreshToken> findLocked(String hash) {
        tokens.familyOf(hash).ifPresent(tokens::lockFamily);
        return tokens.findByTokenHash(hash);
    }

    private Session open(User user, UUID familyId) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new RefreshToken(user, familyId, sha256(raw), Instant.now().plus(props.refreshTokenTtl())));

        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiresAt(now.plus(props.accessTokenTtl()))
                .build();
        String access = jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new Session(new AuthResponse(access, UserResponse.of(user)), raw);
    }

    private static ApiException expired() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Your session has ended. Please log in again.");
    }

    private static ApiException emailTaken() {
        return ApiException.conflict("An account with this email already exists.");
    }

    static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
