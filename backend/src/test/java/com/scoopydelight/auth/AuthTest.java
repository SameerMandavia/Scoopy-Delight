package com.scoopydelight.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class AuthTest extends IntegrationTest {

    private Cookie refreshCookie(MvcResult result) {
        return result.getResponse().getCookie("sd_refresh");
    }

    @Test
    void signupCreatesACustomerWithAHashedPasswordAndAHardenedCookie() throws Exception {
        MvcResult result = signup("Asha@Example.com");

        assertThat(result.getResponse().getStatus()).isEqualTo(201);
        assertThat(read(result).at("/user/email").asText()).isEqualTo("asha@example.com");
        assertThat(read(result).at("/user/role").asText()).isEqualTo("CUSTOMER");
        assertThat(result.getResponse().getHeader("Set-Cookie")).contains("HttpOnly", "SameSite=Strict", "Path=/api/auth");
        assertThat(jdbc.queryForObject("select password_hash from users where email = 'asha@example.com'", String.class)).startsWith("$2");
        assertThat(jdbc.queryForList("select token_hash from refresh_tokens", String.class))
                .doesNotContain(refreshCookie(result).getValue());
    }

    @Test
    void theSameEmailCannotSignUpTwice() throws Exception {
        signup("asha@example.com");
        assertThat(signup("ASHA@example.com").getResponse().getStatus()).isEqualTo(409);
    }

    @Test
    void invalidSignupReturnsProblemDetailsWithFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body(Map.of("name", "A", "email", "nope", "password", "short"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").exists())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() throws Exception {
        signup("asha@example.com");
        MvcResult wrong = login("asha@example.com", "Wrong1234");
        MvcResult unknown = login("nobody@example.com", "Wrong1234");
        assertThat(wrong.getResponse().getStatus()).isEqualTo(401);
        assertThat(wrong.getResponse().getContentAsString()).isEqualTo(unknown.getResponse().getContentAsString());
    }

    @Test
    void meNeedsAToken() throws Exception {
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer rubbish")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", customer("asha@example.com")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Asha"));
    }

    @Test
    void adminAreaIsForAdminsOnly() throws Exception {
        mvc.perform(get("/api/admin/customers")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/customers").header("Authorization", customer("asha@example.com"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/customers").header("Authorization", admin()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2));
    }

    @Test
    void refreshRotatesAndAReusedTokenEndsTheSession() throws Exception {
        Cookie first = refreshCookie(signup("asha@example.com"));

        MvcResult rotated = mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(first)).andReturn();
        assertThat(rotated.getResponse().getStatus()).isEqualTo(200);
        Cookie second = refreshCookie(rotated);
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        // someone replays the old token later: refused, and the new one dies with it
        jdbc.update("update refresh_tokens set revoked_at = now() - interval '31 seconds' where revoked_at is not null");
        mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(first)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(second)).andExpect(status().isUnauthorized());
    }

    private int refresh(Cookie cookie) throws Exception {
        return mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(cookie)).andReturn().getResponse().getStatus();
    }

    @Test
    void anAnswerLostOnTheWayDoesNotEndTheSession() throws Exception {
        Cookie first = refreshCookie(signup("asha@example.com"));
        Cookie lost = refreshCookie(mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(first)).andReturn());
        MvcResult again = mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(first)).andReturn();
        assertThat(again.getResponse().getStatus()).isEqualTo(200);
        assertThat(jdbc.queryForObject("select count(*) from refresh_tokens where revoked_at is null", Integer.class)).isEqualTo(1);

        // the lost token turns up later: somebody else has it, so the login ends
        jdbc.update("update refresh_tokens set revoked_at = now() - interval '31 seconds' where revoked_at is not null");
        assertThat(refresh(lost)).isEqualTo(401);
        assertThat(refresh(refreshCookie(again))).isEqualTo(401);
    }

    @Test
    void afterLogoutAnOldTokenGetsNoSecondChance() throws Exception {
        Cookie first = refreshCookie(signup("asha@example.com"));
        Cookie second = refreshCookie(mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(first)).andReturn());
        mvc.perform(post("/api/auth/logout").with(csrf()).cookie(second)).andExpect(status().isNoContent());
        assertThat(refresh(first)).isEqualTo(401);
        assertThat(refresh(second)).isEqualTo(401);
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        Cookie cookie = refreshCookie(signup("asha@example.com"));
        mvc.perform(post("/api/auth/logout").with(csrf()).cookie(cookie)).andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(cookie)).andExpect(status().isUnauthorized());
    }

    @Test
    void cookieEndpointsNeedTheCsrfToken() throws Exception {
        Cookie cookie = refreshCookie(signup("asha@example.com"));
        mvc.perform(post("/api/auth/refresh").cookie(cookie)).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout").cookie(cookie)).andExpect(status().isForbidden());
        mvc.perform(get("/api/auth/csrf")).andExpect(status().isNoContent());
    }
}
