package com.scoopydelight.shop;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** Closing the shop for a while. */
class ClosingTest extends IntegrationTest {
    private static final Map<String, Object> VANILLA = Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 2); // 198 + 49 delivery

    private MvcResult buy(String token, Map<String, Object> more, Map<String, Object> item) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Asha Rao", "phone", "9876543210", "address", "12 MG Road, Indiranagar", "pin", "560038", "items", List.of(item)));
        cart.putAll(more);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    private String kitchenLogin(String admin) throws Exception {
        ok(send(post("/api/admin/staff"), admin, Map.of("name", "Ravi", "email", "ravi@example.com", "password", "Kitchen123")));
        return bearer(login("ravi@example.com", "Kitchen123"));
    }

    @Test
    void aClosedShopTakesNoOrdersUntilItIsOpened() throws Exception {
        String admin = admin();
        assertThat(ok(mvc.perform(get("/api/shop")).andReturn()).get("closed").isNull()).isTrue();
        ok(send(put("/api/admin/shop/closed"), admin, Map.of("message", " Too many orders tonight ")));
        assertThat(ok(mvc.perform(get("/api/shop")).andReturn()).at("/closed/message").asText()).isEqualTo("Too many orders tonight");
        JsonNode times = ok(mvc.perform(get("/api/slots")).andReturn());
        assertThat(times.get("openNow").asBoolean()).isFalse();
        assertThat(times.get("slots")).isEmpty();
        assertThat(refused(buy(null, Map.of(), VANILLA), 409)).contains("takes no orders");
        assertThat(jdbc.queryForObject("select count(*) from orders", Integer.class)).isZero();

        ok(send(delete("/api/admin/shop/closed"), admin, null));
        ok(send(delete("/api/admin/shop/closed"), admin, null)); // twice does no harm
        ok(buy(null, Map.of(), VANILLA));
        assertThat(activity(admin)).contains("Shop open → closed until you open it (“Too many orders tonight”)", "Shop closed until you open it (“Too many orders tonight”) → open");
    }

    @Test
    void aClosingWithATimeLeavesTheTimesAfterItAndEndsByItself() throws Exception {
        String admin = admin();
        LocalDate today = clock.instant().atZone(ZoneId.of("Asia/Kolkata")).toLocalDate();
        String until = today.plusDays(1) + "T13:00";
        ok(send(put("/api/admin/shop/closed"), admin, Map.of("message", "Back tomorrow at 1", "until", until)));
        JsonNode slots = ok(mvc.perform(get("/api/slots")).andReturn()).get("slots");
        String first = today.plusDays(1).atTime(13, 0).atZone(ZoneId.of("Asia/Kolkata")).toInstant().toString();
        assertThat(slots.get(0).get("start").asText()).isEqualTo(first);
        assertThat(refused(buy(null, Map.of(), VANILLA), 409)).contains("pick a delivery time");
        String tooEarly = today.atTime(18, 0).atZone(ZoneId.of("Asia/Kolkata")).toInstant().toString();
        assertThat(refused(buy(null, Map.of("slotStart", tooEarly), VANILLA), 409)).contains("no longer available");
        ok(buy(null, Map.of("slotStart", first), VANILLA));

        clock.setDate(today.plusDays(2));
        assertThat(ok(mvc.perform(get("/api/shop")).andReturn()).get("closed").isNull()).isTrue();
        ok(buy(null, Map.of(), VANILLA));
    }

    @Test
    void onlyAnAdminClosesTheShopAndNotForATimeInThePast() throws Exception {
        String admin = admin();
        refused(send(put("/api/admin/shop/closed"), admin, Map.of("until", "2020-01-01T11:00")), 400);
        refused(send(put("/api/admin/shop/closed"), admin, Map.of("until", "2999-01-01T11:00")), 400);
        refused(send(put("/api/admin/shop/closed"), admin, Map.of("until", "tomorrow")), 400);
        refused(send(put("/api/admin/shop/closed"), admin, Map.of("message", "x".repeat(121))), 400);
        refused(send(put("/api/admin/shop/closed"), null, Map.of()), 401);
        refused(send(put("/api/admin/shop/closed"), kitchenLogin(admin), Map.of()), 403);
        ok(buy(null, Map.of(), VANILLA));
    }
}
