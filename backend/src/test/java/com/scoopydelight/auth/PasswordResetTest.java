package com.scoopydelight.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.scoopydelight.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class PasswordResetTest extends IntegrationTest {

    private int forgot(String email) throws Exception {
        return mvc.perform(post("/api/auth/forgot").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("email", email)))).andReturn().getResponse().getStatus();
    }

    private int reset(String token, String password) throws Exception {
        return mvc.perform(post("/api/auth/reset").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("token", token, "password", password)))).andReturn().getResponse().getStatus();
    }

    private String tokenFromMail() throws Exception {
        var mail = mailer.next(10);
        assertThat(mail).isNotNull();
        assertThat(mail.text()).contains("http://localhost:5173/reset-password#");
        return mail.text().split("#")[1].split("\\s")[0];
    }

    private int statusOfLogin(String password) throws Exception {
        return login("asha@example.com", password).getResponse().getStatus();
    }

    @Test
    void theLinkWorksOnceAndEndsEveryOldLogin() throws Exception {
        Cookie old = signup("asha@example.com").getResponse().getCookie("sd_refresh");
        assertThat(forgot(" ASHA@example.com ")).isEqualTo(204);
        String token = tokenFromMail();
        assertThat(jdbc.queryForObject("select token_hash from password_resets", String.class)).isNotEqualTo(token);

        assertThat(reset(token, "short")).isEqualTo(400);
        assertThat(reset(token, "Different99")).isEqualTo(204);
        assertThat(statusOfLogin("Secret123")).isEqualTo(401);
        assertThat(statusOfLogin("Different99")).isEqualTo(200);
        assertThat(mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(old)).andReturn().getResponse().getStatus()).isEqualTo(401);
        assertThat(reset(token, "Another999")).isEqualTo(400);
    }

    @Test
    void anOldLinkAndAMadeUpLinkDoNotWork() throws Exception {
        signup("asha@example.com");
        forgot("asha@example.com");
        String token = tokenFromMail();
        jdbc.update("update password_resets set expires_at = now() - interval '1 second'");
        assertThat(reset(token, "Different99")).isEqualTo(400);
        assertThat(reset("made-up", "Different99")).isEqualTo(400);
        assertThat(statusOfLogin("Secret123")).isEqualTo(200);
    }

    @Test
    void anUnknownEmailGetsTheSameAnswerButNoMail() throws Exception {
        assertThat(forgot("nobody@example.com")).isEqualTo(204);
        assertThat(mailer.next(1)).isNull();
    }

    @Test
    void nobodyCanFillAnInbox() throws Exception {
        signup("asha@example.com");
        for (int i = 0; i < 3; i++) {
            assertThat(forgot("asha@example.com")).isEqualTo(204);
            assertThat(mailer.next(10)).isNotNull();
        }
        assertThat(forgot("asha@example.com")).isEqualTo(204);
        assertThat(mailer.next(1)).isNull();
        forgot("asha@example.com");
        assertThat(forgot("asha@example.com")).isEqualTo(429);
    }

    @Test
    void withoutEmailSetUpItSaysSo() throws Exception {
        mailer.ready = false;
        assertThat(forgot("asha@example.com")).isEqualTo(503);
    }
}
