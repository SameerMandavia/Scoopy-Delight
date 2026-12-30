package com.scoopydelight.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.scoopydelight.IntegrationTest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** The list of orders to make. */
class KitchenTest extends IntegrationTest {
    private MvcResult place(String token, Map<String, Object> extra) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Ravi Kumar", "phone", "9876543210", "address", "12 MG Road, Indiranagar",
                "pin", "560038", "items", List.of(Map.of("flavourId", "mint-chip", "size", "small", "qty", 1))));
        cart.putAll(extra);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    private static int status(MvcResult r) {
        return r.getResponse().getStatus();
    }

    private List<String> kitchen(String admin) throws Exception {
        var codes = new ArrayList<String>();
        read(send(get("/api/admin/kitchen"), admin, null)).forEach(o -> codes.add(o.get("code").asText()));
        return codes;
    }

    @Test
    void theKitchenSeesOpenOrdersTheMostUrgentFirst() throws Exception {
        String admin = admin();
        String slot = clock.instant().plusSeconds(3 * 3600).toString();
        String later = read(place(null, Map.of("slotStart", slot))).get("code").asText();
        String first = read(place(null, Map.of())).get("code").asText();
        String second = read(place(null, Map.of())).get("code").asText();
        // the clock of the tests says noon, but orders are stamped with the real time
        jdbc.update("update orders set placed_at = ?::timestamptz where code = ?", clock.instant().minusSeconds(600).toString(), first);
        jdbc.update("update orders set placed_at = ?::timestamptz where code = ?", clock.instant().minusSeconds(300).toString(), second);
        assertThat(kitchen(admin)).containsExactly(first, second, later);

        send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(first), "status", "PREPARING"));
        assertThat(kitchen(admin)).containsExactly(first, second, later);
        assertThat(status(send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(first), "status", "READY")))).isEqualTo(200);
        assertThat(kitchen(admin)).containsExactly(first, second, later); // still on the counter, until the rider takes it
        send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(first), "status", "OUT"));
        assertThat(kitchen(admin)).containsExactly(second, later);

        jdbc.update("update orders set placed_at = now() - interval '25 hours' where code = ?", second); // forgotten yesterday
        assertThat(kitchen(admin)).containsExactly(later);

        assertThat(status(send(get("/api/admin/kitchen"), null, null))).isEqualTo(401);
        assertThat(status(send(get("/api/admin/kitchen"), customer("asha@example.com"), null))).isEqualTo(403);
    }
}
