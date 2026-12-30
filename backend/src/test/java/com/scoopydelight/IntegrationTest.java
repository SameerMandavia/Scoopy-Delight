package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.scoopydelight.auth.AdminBootstrap;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Base class: the whole application against the scoopy_test database, emptied before each test. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(IntegrationTest.Time.class)
public abstract class IntegrationTest {
    @TestConfiguration
    static class Time {
        @Bean
        @Primary
        TestClock testClock() {
            return new TestClock();
        }

        @Bean
        @Primary
        TestMailer testMailer() {
            return new TestMailer();
        }
    }

    @Autowired protected TestClock clock;
    @Autowired protected TestMailer mailer;
    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper json;
    @Autowired protected JdbcTemplate jdbc;
    @Autowired private AdminBootstrap adminBootstrap;
    @Autowired private com.scoopydelight.auth.LoginThrottle throttle;

    @BeforeEach
    void cleanDatabase() throws Exception {
        String database = jdbc.queryForObject("select current_database()", String.class);
        if (!database.endsWith("_test")) {
            throw new IllegalStateException("Refusing to wipe database " + database);
        }
        wipe();
        clock.setHour(12); // the shop is open
        throttle.clear();
        mailer.clear();
        adminBootstrap.run(null);
    }

    /** Tables that tests write to; grows with each migration. */
    protected void wipe() {
        jdbc.execute("truncate table order_items, orders, activity_log, refresh_tokens, users, shop_settings, delivery_slots, contact_messages restart identity cascade"); // cascade also empties reviews, favourites, notifications
        jdbc.execute("delete from coupons where code not in ('SCOOP10', 'RAIN10', 'XMAS10')");
        jdbc.execute("update coupons set percent = 10, active = true, min_order = 0, expires_on = null, usage_limit = null, used = 0, title = '', description = '', categories = '', flavours = ''");
        jdbc.execute("delete from flavours where sort_order > 14"); // the ones a test added
        jdbc.execute("update flavours set price = default_price, stock = 40, sold_out = false, hidden = false");
    }

    protected String body(Object value) throws Exception {
        return json.writeValueAsString(value);
    }

    protected JsonNode read(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString());
    }

    protected MvcResult signup(String email) throws Exception {
        return mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body(java.util.Map.of("name", "Asha", "email", email, "password", "Secret123")))).andReturn();
    }

    protected MvcResult login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body(java.util.Map.of("email", email, "password", password)))).andReturn();
    }

    /** An Authorization header value. */
    protected String bearer(MvcResult result) throws Exception {
        return "Bearer " + read(result).get("accessToken").asText();
    }

    protected String customer(String email) throws Exception {
        return bearer(signup(email));
    }

    protected String admin() throws Exception {
        return bearer(login("admin@scoopy.demo", "test-only-Admin1"));
    }

    /** Any request; `token` and `body` may be null. */
    protected MvcResult send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        if (token != null) {
            request.header("Authorization", token);
        }
        return mvc.perform(body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(body(body))).andReturn();
    }

    protected JsonNode ok(MvcResult result) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isBetween(200, 204);
        return result.getResponse().getContentAsString().isEmpty() ? null : read(result);
    }

    protected String refused(MvcResult result, int status) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(status);
        return read(result).path("detail").asText();
    }

    /** What the admin sees in Activity, newest first. */
    protected List<String> activity(String admin) throws Exception {
        return read(send(get("/api/admin/activity"), admin, null)).findValuesAsText("message");
    }
}
