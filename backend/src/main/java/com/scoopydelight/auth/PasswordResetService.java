package com.scoopydelight.auth;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.config.AppProperties;
import com.scoopydelight.mail.Mailer;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** "Forgot your password?": a link by email that works once, for 30 minutes. */
@Service
public class PasswordResetService {
    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int PER_HOUR = 3;

    private final JdbcClient db;
    private final PasswordEncoder encoder;
    private final Mailer mailer;
    private final LoginThrottle throttle;
    private final AppProperties props;

    PasswordResetService(JdbcClient db, PasswordEncoder encoder, Mailer mailer, LoginThrottle throttle, AppProperties props) {
        this.db = db;
        this.encoder = encoder;
        this.mailer = mailer;
        this.throttle = throttle;
        this.props = props;
    }

    /** The answer is the same, and takes the same time, whether or not the account exists: the work happens afterwards. */
    public void request(String rawEmail, String address) {
        String email = AuthService.normalise(rawEmail);
        throttle.attempt("reset|" + email, address);
        if (!mailer.ready()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "We can’t send emails right now. Please contact the shop.");
        }
        Thread.startVirtualThread(() -> {
            try {
                send(email);
            } catch (RuntimeException e) {
                log.error("The password reset email could not be sent", e);
            }
        });
    }

    private void send(String email) {
        UUID user = db.sql("SELECT id FROM users WHERE email = :email").param("email", email).query(UUID.class).optional().orElse(null);
        if (user == null) {
            return;
        }
        db.sql("DELETE FROM password_resets WHERE user_id = :user AND created_at < now() - interval '1 day'").param("user", user).update();
        int recent = db.sql("SELECT count(*) FROM password_resets WHERE user_id = :user AND created_at > now() - interval '1 hour'")
                .param("user", user).query(Integer.class).single();
        if (recent >= PER_HOUR) {
            return; // nobody can fill this person's inbox
        }
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        db.sql("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (:user, :hash, now() + interval '30 minutes')")
                .param("user", user).param("hash", AuthService.sha256(token)).update();
        // after the #, so the token never reaches a server log or another site
        String link = props.siteUrl() + "/reset-password#" + token;
        mailer.send(email, "Choose a new password / नया पासवर्ड चुनें", """
                Hello,

                open this link to choose a new password for Scoopy Delight. It works once, for 30 minutes:
                %s

                Did you not ask for this? Then ignore this email. Your password stays the same.


                नमस्ते,

                Scoopy Delight का नया पासवर्ड चुनने के लिए ऊपर का लिंक खोलें। यह एक बार, 30 मिनट तक काम करता है।
                अगर आपने यह नहीं माँगा था, तो इस ईमेल को छोड़ दें। आपका पासवर्ड नहीं बदलेगा।
                """.formatted(link));
    }

    /** Also ends every login of this account: whoever knew the old password is out. */
    @Transactional
    public void reset(String token, String password) {
        UUID user = db.sql("""
                        UPDATE password_resets SET used_at = now()
                         WHERE token_hash = :hash AND used_at IS NULL AND expires_at > now() RETURNING user_id""")
                .param("hash", AuthService.sha256(token)).query(UUID.class).optional()
                .orElseThrow(() -> ApiException.badRequest("This link is no longer valid. Please ask for a new one."));
        db.sql("UPDATE users SET password_hash = :hash WHERE id = :user").param("hash", encoder.encode(password)).param("user", user).update();
        db.sql("UPDATE password_resets SET used_at = now() WHERE user_id = :user AND used_at IS NULL").param("user", user).update();
        db.sql("UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = :user AND revoked_at IS NULL").param("user", user).update();
    }
}
