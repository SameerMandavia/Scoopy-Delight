package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class SecurityTest extends IntegrationTest {

    private int attempt(String email, String password) throws Exception {
        return login(email, password).getResponse().getStatus();
    }

    @Test
    void passwordGuessingIsSlowedDown() throws Exception {
        signup("asha@example.com");
        for (int i = 0; i < 5; i++) {
            assertThat(attempt("asha@example.com", "Wrong1234")).isEqualTo(401);
        }
        // even the right password must wait now
        assertThat(attempt("asha@example.com", "Secret123")).isEqualTo(429);
        assertThat(attempt("admin@scoopy.demo", "test-only-Admin1")).isEqualTo(200);
    }

    @Test
    void onlyOurOwnFrontendMayCallFromABrowser() throws Exception {
        mvc.perform(options("/api/flavours").header("Origin", "http://localhost:5173").header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(options("/api/flavours").header("Origin", "https://evil.example").header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    @Test
    void securityHeadersAreSent() throws Exception {
        mvc.perform(get("/api/flavours"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"));
    }

    @Test
    void junkInputIsA400NotA500() throws Exception {
        mvc.perform(get("/api/flavours?sort=nonsense")).andExpect(status().isOk());
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("{not json")
                .header("Idempotency-Key", UUID.randomUUID())).andExpect(status().isBadRequest());
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/orders?status=BOGUS").header("Authorization", admin())).andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/reports/overview?from=yesterday").header("Authorization", admin())).andExpect(status().isBadRequest());
    }

    @Test
    void apiDocsAreServed() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    }
}
