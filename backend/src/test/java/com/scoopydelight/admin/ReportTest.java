package com.scoopydelight.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** The Reports page. */
class ReportTest extends IntegrationTest {
    private static final Map<String, Object> VANILLA = Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 2); // 198 + 49 delivery

    private MvcResult buy(String token, Map<String, Object> more, Map<String, Object> item) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Asha Rao", "phone", "9876543210", "address", "12 MG Road, Indiranagar", "pin", "560038", "items", List.of(item)));
        cart.putAll(more);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    @Test
    void reportsShowBusyHoursReturningCustomersAndCoupons() throws Exception {
        String admin = admin();
        String asha = customer("asha@example.com");
        ok(buy(asha, Map.of("coupon", "SCOOP10"), VANILLA)); // 198 - 20 + 49 = 227
        ok(buy(asha, Map.of("phone", "9000000001"), VANILLA)); // 247: the same account with another number
        ok(buy(null, Map.of("phone", "9000000002"), VANILLA));
        ok(buy(null, Map.of("phone", "9000000003"), VANILLA));
        // a gift counts for the person who paid
        ok(buy(null, Map.of("phone", "9000000009", "gift", Map.of("from", "Ravi", "phone", "9000000003")), VANILLA));
        String gone = ok(buy(null, Map.of("phone", "9000000002", "coupon", "SCOOP10"), VANILLA)).get("code").asText();
        ok(send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(gone), "status", "CANCELLED")));
        jdbc.update("update orders set placed_at = '2026-06-01T12:30:00Z', slot_start = null"); // Monday 18:00 in India
        jdbc.update("update orders set placed_at = placed_at + interval '1 minute' where gift_from is not null"); // the latest order gives the name

        JsonNode all = ok(send(get("/api/admin/reports/details"), admin, null));
        assertThat(all.get("busy")).hasSize(1);
        assertThat(all.at("/busy/0").toString()).isEqualTo("{\"day\":1,\"hour\":18,\"orders\":5,\"total\":1215}");
        assertThat(all.get("loyalty").toString()).isEqualTo("{\"customers\":3,\"returning\":2,\"total\":1215,\"returningTotal\":968}");
        assertThat(all.get("regulars").findValuesAsText("name")).containsExactly("Ravi", "Asha");
        assertThat(all.at("/regulars/1/account").asBoolean()).isTrue();
        assertThat(all.get("coupons").toString()).isEqualTo("[{\"code\":\"SCOOP10\",\"orders\":1,\"discount\":20,\"total\":227}]");

        // an order counts at its delivery time, and somebody who came back in the range was here before it
        jdbc.update("update orders set placed_at = '2026-06-08T05:30:00Z', slot_start = '2026-06-09T14:00:00Z' where coupon_code is null and user_id is not null");
        JsonNode later = ok(send(get("/api/admin/reports/details?from=2026-06-07T00:00:00Z"), admin, null));
        assertThat(later.at("/busy/0").toString()).isEqualTo("{\"day\":2,\"hour\":19,\"orders\":1,\"total\":247}");
        assertThat(later.get("loyalty").toString()).isEqualTo("{\"customers\":1,\"returning\":1,\"total\":247,\"returningTotal\":247}");
        assertThat(later.at("/regulars/0/orders").asInt()).isEqualTo(2);
        assertThat(later.get("coupons")).isEmpty();

        JsonNode none = ok(send(get("/api/admin/reports/details?from=2027-06-07T00:00:00Z"), admin, null));
        assertThat(none.at("/loyalty/customers").asInt()).isZero();
        refused(send(get("/api/admin/reports/details?zone=Nowhere"), admin, null), 400);
        refused(send(get("/api/admin/reports/details"), asha, null), 403);
    }
}
