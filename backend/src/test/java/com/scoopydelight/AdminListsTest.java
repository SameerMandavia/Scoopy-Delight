package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Search, filters and pages of the admin lists, the text of coupons, and what the activity log says. */
class AdminListsTest extends IntegrationTest {
    private String admin;

    @BeforeEach
    void signIn() throws Exception {
        admin = admin();
    }

    private JsonNode list(String path, Object... values) throws Exception {
        var res = mvc.perform(get("/api/admin/" + path, values).header("Authorization", admin)).andReturn();
        assertThat(res.getResponse().getStatus()).as(path).isEqualTo(200);
        return read(res);
    }

    private int status(MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body(body));
        }
        return mvc.perform(request.header("Authorization", admin)).andReturn().getResponse().getStatus();
    }

    private static List<String> texts(JsonNode page, String field) {
        return page.get("items").findValuesAsText(field);
    }

    private static Map<String, Object> rules(Object... more) {
        var rules = new HashMap<String, Object>(Map.of("percent", 20, "active", true, "minOrder", 0));
        for (int i = 0; i < more.length; i += 2) {
            rules.put((String) more[i], more[i + 1]);
        }
        return rules;
    }

    @Test
    void couponTextIsSavedShownAndCleared() throws Exception {
        assertThat(status(post("/api/admin/coupons"), Map.of("code", "DIWALI", "rules", rules("title", " Diwali offer ", "description", "20% off all kulfi")))).isEqualTo(201);
        JsonNode shown = read(mvc.perform(get("/api/coupons/diwali")).andReturn());
        assertThat(shown.get("title").asText()).isEqualTo("Diwali offer");
        assertThat(shown.get("description").asText()).isEqualTo("20% off all kulfi");
        assertThat(shown.get("percent").asInt()).isEqualTo(20);

        assertThat(status(put("/api/admin/coupons/DIWALI"), rules("title", "x".repeat(61)))).isEqualTo(400);
        assertThat(status(put("/api/admin/coupons/DIWALI"), rules("description", "x".repeat(201)))).isEqualTo(400);
        assertThat(status(put("/api/admin/coupons/DIWALI"), rules("title", "x".repeat(60), "description", "y".repeat(200)))).isEqualTo(200);
        assertThat(status(put("/api/admin/coupons/DIWALI"), rules())).isEqualTo(200);
        assertThat(read(mvc.perform(get("/api/coupons/DIWALI")).andReturn()).get("title").asText()).isEmpty();
        assertThat(status(put("/api/admin/coupons/NOPE"), rules())).isEqualTo(404);
    }

    @Test
    void couponsAreSearchedAndFilteredByState() throws Exception {
        for (String code : List.of("ENDED", "SPENT", "SILENT")) {
            status(post("/api/admin/coupons"), Map.of("code", code, "rules", rules("title", "Party " + code)));
        }
        jdbc.execute("update coupons set expires_on = '2020-01-01' where code = 'ENDED'");
        jdbc.execute("update coupons set usage_limit = 2, used = 2 where code = 'SPENT'");
        jdbc.execute("update coupons set active = false, expires_on = '2020-01-01' where code = 'SILENT'");
        assertThat(texts(list("coupons?state=EXPIRED"), "code")).containsExactly("ENDED");
        assertThat(texts(list("coupons?state=USED_UP"), "code")).containsExactly("SPENT");
        assertThat(texts(list("coupons?state=OFF"), "code")).containsExactly("SILENT");
        assertThat(texts(list("coupons?state=ON"), "code")).containsExactlyInAnyOrder("SCOOP10", "RAIN10", "XMAS10");
        assertThat(list("coupons?q=party").get("total").asInt()).isEqualTo(3);
        assertThat(list("coupons?q={q}", "%").get("total").asInt()).isZero(); // a typed % is not a wildcard
        JsonNode second = list("coupons?page=1&size=4");
        assertThat(second.get("total").asInt()).isEqualTo(6);
        assertThat(second.get("items").size()).isEqualTo(2);
    }

    @Test
    void customersAndMessagesAreSearched() throws Exception {
        signup("asha@example.com");
        signup("ravi@example.com");
        assertThat(texts(list("customers?q=RAVI"), "email")).containsExactly("ravi@example.com");
        assertThat(list("customers?q=RAVI").get("total").asInt()).isEqualTo(1);

        for (String[] m : new String[][] {{"Meera", "Do you cater for birthdays?"}, {"Kabir", "Is the kulfi eggless?"}}) {
            jdbc.update("insert into contact_messages (name, email, body, is_done) values (?, 'x@example.com', ?, ?)", m[0], m[1], m[0].equals("Kabir"));
        }
        assertThat(texts(list("messages?q=birthday"), "name")).containsExactly("Meera");
        assertThat(texts(list("messages?done=true"), "name")).containsExactly("Kabir");
        assertThat(texts(list("messages?done=false"), "name")).containsExactly("Meera");
        assertThat(list("messages?q=meera&done=true").get("total").asInt()).isZero();
        assertThat(list("messages").get("total").asInt()).isEqualTo(2);
    }

    @Test
    void ordersAreFilteredByDayInTheReadersTimeZone() throws Exception {
        assertThat(status(post("/api/admin/sample-orders"), null)).isEqualTo(201);
        jdbc.execute("update orders set placed_at = '2026-03-10T10:00:00Z'");
        String first = jdbc.queryForObject("select min(code) from orders", String.class);
        jdbc.update("update orders set placed_at = '2026-03-04T19:00:00Z' where code = ?", first); // 5 March in India, still the 4th in London
        assertThat(texts(list("orders?from=2026-03-05&to=2026-03-05"), "code")).containsExactly(first);
        assertThat(list("orders?from=2026-03-05&to=2026-03-05&zone=Europe/London").get("total").asInt()).isZero();
        assertThat(list("orders?to=2026-03-09").get("total").asInt()).isEqualTo(1);
        assertThat(list("orders?from=2026-03-06").get("total").asInt()).isEqualTo(23);
        String csv = mvc.perform(get("/api/admin/orders/export?to=2026-03-09").header("Authorization", admin)).andReturn().getResponse().getContentAsString();
        assertThat(csv.lines().count()).isEqualTo(2); // headings and one order
        assertThat(status(get("/api/admin/orders?from=99999-01-01"), null)).isEqualTo(400);
        assertThat(status(get("/api/admin/orders?to=2101-01-01"), null)).isEqualTo(400);
        assertThat(status(get("/api/admin/orders?from=yesterday"), null)).isEqualTo(400);
    }

    @Test
    void activitySaysWhatChangedAndIsFiltered() throws Exception {
        status(patch("/api/admin/flavours/mint-chip"), Map.of("price", 150));
        status(patch("/api/admin/flavours/mint-chip"), Map.of("soldOut", true));
        status(put("/api/admin/coupons/SCOOP10"), rules("percent", 15, "title", "Hello"));
        status(put("/api/admin/coupons/SCOOP10"), rules("percent", 15, "title", "Hello")); // nothing changed: nothing written
        status(post("/api/admin/activity"), Map.of("message", "Theme by the calendar → Diwali"));
        status(post("/api/admin/sample-orders"), null);
        String code = jdbc.queryForObject("select code from orders where status = 'PLACED'", String.class);
        status(patch("/api/admin/orders/status"), Map.of("codes", List.of(code), "status", "PREPARING"));

        assertThat(texts(list("activity?kind=MENU"), "message")).containsExactly("Mint Chip in stock → sold out", "Mint Chip price ₹109 → ₹150");
        assertThat(texts(list("activity?kind=COUPONS"), "message")).containsExactly("SCOOP10 title empty → “Hello”", "SCOOP10 discount 10% → 15%");
        assertThat(texts(list("activity?kind=THEMES"), "message")).containsExactly("Theme by the calendar → Diwali");
        assertThat(texts(list("activity?kind=ORDERS"), "message")).containsExactly(code + ": Order placed → Scooping", "Added 24 sample orders");
        assertThat(list("activity?q=mint").get("total").asInt()).isEqualTo(2);
        JsonNode people = list("activity/people");
        assertThat(people.size()).isEqualTo(1);
        assertThat(list("activity?actor={who}", people.get(0).asText()).get("total").asInt()).isEqualTo(7);
        assertThat(list("activity?actor=Nobody").get("total").asInt()).isZero();
        jdbc.execute("update activity_log set at = '2026-03-04T10:00:00Z' where kind = 'THEMES'");
        assertThat(texts(list("activity?to=2026-03-04"), "kind")).containsExactly("THEMES");
        assertThat(status(get("/api/admin/activity?kind=FOOD"), null)).isEqualTo(400);
    }
}
