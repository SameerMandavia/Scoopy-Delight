package com.scoopydelight.staff;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** Logins for the kitchen, and what they may do. */
class KitchenLoginTest extends IntegrationTest {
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
    void aKitchenLoginSeesOrdersWithoutCustomersOrPrices() throws Exception {
        String admin = admin();
        String cook = kitchenLogin(admin);
        String code = ok(buy(null, Map.of("gift", Map.of("from", "Nisha", "phone", "9123456780", "message", "Enjoy!")), VANILLA)).get("code").asText();
        var answer = send(get("/api/admin/kitchen"), cook, null);
        JsonNode order = ok(answer).get(0);
        assertThat(order.get("code").asText()).isEqualTo(code);
        assertThat(order.at("/items/0/name").asText()).isEqualTo("Vanilla Bean");
        assertThat(order.at("/gift/message").asText()).isEqualTo("Enjoy!");
        assertThat(answer.getResponse().getContentAsString()).doesNotContain("Asha", "98765", "91234", "MG Road", "560038", "247", "198", "99", "total", "unit");

        for (String path : List.of("orders", "orders/export", "customers", "reports/overview", "reports/details", "coupons", "messages", "activity", "staff", "order-alert")) {
            assertThat(send(get("/api/admin/" + path), cook, null).getResponse().getStatus()).as(path).isEqualTo(403);
        }
        refused(send(patch("/api/admin/flavours/vanilla-bean"), cook, Map.of("price", 1)), 403);
        refused(send(patch("/api/admin/orders/status"), cook, Map.of("codes", List.of(code), "status", "CANCELLED")), 403);
        assertThat(refused(buy(cook, Map.of(), VANILLA), 403)).contains("Staff accounts");
        assertThat(ok(send(get("/api/orders/" + code), cook, null)).get("phone").isNull()).isTrue();
        refused(send(get("/api/admin/kitchen"), customer("asha@example.com"), null), 403);
    }

    @Test
    void theKitchenMovesAnOrderButDoesNotCancelOrDeliver() throws Exception {
        String admin = admin();
        String cook = kitchenLogin(admin);
        String code = ok(buy(null, Map.of(), VANILLA)).get("code").asText();
        String path = "/api/admin/kitchen/" + code;
        for (String next : List.of("PREPARING", "READY", "OUT", "READY", "OUT")) {
            ok(send(patch(path), cook, Map.of("status", next)));
        }
        assertThat(jdbc.queryForObject("select status from orders", String.class)).isEqualTo("OUT");
        for (String next : List.of("CANCELLED", "DELIVERED", "PLACED")) {
            refused(send(patch(path), cook, Map.of("status", next)), 409);
        }
        refused(send(patch(path), cook, Map.of()), 400);
        refused(send(patch("/api/admin/kitchen/SD000"), cook, Map.of("status", "READY")), 404);
        ok(send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(code), "status", "DELIVERED")));
        refused(send(patch(path), cook, Map.of("status", "OUT")), 409);
        JsonNode lines = read(send(get("/api/admin/activity?actor=Ravi"), admin, null)).get("items");
        assertThat(lines.get(0).get("message").asText()).isEqualTo(code + ": Ready → On the way");
    }

    @Test
    void removingALoginOrChangingItsPasswordEndsItAtOnce() throws Exception {
        String admin = admin();
        kitchenLogin(admin);
        assertThat(refused(send(post("/api/admin/staff"), admin, Map.of("name", "Ravi", "email", "RAVI@example.com", "password", "Kitchen123")), 409)).contains("already exists");
        var session = login("ravi@example.com", "Kitchen123");
        String id = read(session).at("/user/id").asText();
        refused(send(put("/api/admin/staff/" + id + "/password"), admin, Map.of("password", "short")), 400);
        ok(send(put("/api/admin/staff/" + id + "/password"), admin, Map.of("password", "Another123")));
        assertThat(login("ravi@example.com", "Kitchen123").getResponse().getStatus()).isEqualTo(401);
        assertThat(mvc.perform(post("/api/auth/refresh").with(csrf()).cookie(session.getResponse().getCookies())).andReturn().getResponse().getStatus()).isEqualTo(401);

        String cook = bearer(login("ravi@example.com", "Another123"));
        ok(send(get("/api/admin/kitchen"), cook, null));
        ok(send(delete("/api/admin/staff/" + id), admin, null));
        refused(send(get("/api/admin/kitchen"), cook, null), 401); // the token itself is still good for some minutes
        assertThat(login("ravi@example.com", "Another123").getResponse().getStatus()).isEqualTo(401);
        assertThat(activity(admin)).contains("Added a kitchen login for Ravi", "New password for Ravi", "Removed the kitchen login of Ravi");
    }

    @Test
    void adminsAndCustomersCannotBeChangedAsStaff() throws Exception {
        String admin = admin();
        JsonNode staff = ok(send(get("/api/admin/staff"), admin, null));
        assertThat(staff).hasSize(1);
        String me = staff.get(0).get("id").asText();
        String asha = read(signup("asha@example.com")).at("/user/id").asText();
        for (String id : List.of(me, asha)) {
            refused(send(delete("/api/admin/staff/" + id), admin, null), 404);
            refused(send(put("/api/admin/staff/" + id + "/password"), admin, Map.of("password", "Another123")), 404);
        }
        refused(send(get("/api/admin/staff"), null, null), 401);
    }
}
