package com.scoopydelight.birthday;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class BirthdayTest extends IntegrationTest {
    private MvcResult place(String token, Map<String, Object> extra) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Ravi Kumar", "phone", "9876543210", "address", "12 MG Road, Indiranagar",
                "pin", "560038", "items", List.of(Map.of("flavourId", "mint-chip", "size", "small", "qty", 1))));
        cart.putAll(extra);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    private static int status(MvcResult r) {
        return r.getResponse().getStatus();
    }

    private JsonNode birthday(String token, int month, int day) throws Exception {
        return read(send(put("/api/me/birthday"), token, Map.of("month", month, "day", day)));
    }

    private JsonNode birthday(String token) throws Exception {
        return read(send(get("/api/me/birthday"), token, null));
    }

    @Test
    void theCouponIsPersonalAndWorksOnce() throws Exception {
        clock.setDate(LocalDate.of(2027, 5, 1));
        String asha = customer("asha@example.com");
        assertThat(birthday(asha).get("month").isNull()).isTrue();
        JsonNode treat = birthday(asha, 5, 4).get("treat");
        String code = treat.get("code").asText();
        assertThat(treat.get("percent").asInt()).isEqualTo(20);
        assertThat(treat.get("until").asText()).isEqualTo("2027-05-07");
        assertThat(birthday(asha).at("/treat/code").asText()).isEqualTo(code); // the same one again

        String ravi = customer("ravi@example.com");
        assertThat(status(send(get("/api/coupons/" + code), null, null))).isEqualTo(400);
        assertThat(status(send(get("/api/coupons/" + code), ravi, null))).isEqualTo(400);
        assertThat(status(send(get("/api/coupons/" + code), asha, null))).isEqualTo(200);
        assertThat(status(place(null, Map.of("coupon", code)))).isEqualTo(400);
        assertThat(status(place(ravi, Map.of("coupon", code)))).isEqualTo(400);

        JsonNode order = read(place(asha, Map.of("coupon", code)));
        assertThat(order.get("discount").asInt()).isEqualTo(22); // 20% of 109, rounded
        assertThat(birthday(asha).at("/treat/used").asBoolean()).isTrue();
        assertThat(status(place(asha, Map.of("coupon", code)))).isEqualTo(409);

        // the shop's own list stays clean, and a cancelled order gives the treat back
        String admin = admin();
        assertThat(send(get("/api/admin/coupons"), admin, null).getResponse().getContentAsString()).doesNotContain(code);
        send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(order.get("code").asText()), "status", "CANCELLED"));
        assertThat(birthday(asha).at("/treat/used").asBoolean()).isFalse();
    }

    @Test
    void oneTreatAYearEvenWithANewBirthday() throws Exception {
        String asha = customer("asha@example.com");
        clock.setDate(LocalDate.of(2027, 5, 1));
        assertThat(birthday(asha, 5, 10).get("treat").isNull()).isTrue(); // too early
        String code = birthday(asha, 5, 1).at("/treat/code").asText();
        clock.setDate(LocalDate.of(2027, 8, 1));
        assertThat(birthday(asha, 8, 1).get("treat").isNull()).isTrue();
        clock.setDate(LocalDate.of(2028, 7, 30));
        assertThat(birthday(asha).at("/treat/code").asText()).startsWith("BDAY").isNotEqualTo(code);
        assertThat(jdbc.queryForObject("select count(*) from birthday_treats", Integer.class)).isEqualTo(2);
    }

    @Test
    void newYearAndLeapDays() throws Exception {
        String asha = customer("asha@example.com");
        clock.setDate(LocalDate.of(2027, 12, 30));
        assertThat(birthday(asha, 1, 1).at("/treat/until").asText()).isEqualTo("2028-01-04");
        clock.setDate(LocalDate.of(2027, 3, 3));
        String ravi = customer("ravi@example.com");
        assertThat(birthday(ravi, 2, 29).at("/treat/until").asText()).isEqualTo("2027-03-03");
    }

    @Test
    void wrongDatesAndForgetting() throws Exception {
        String asha = customer("asha@example.com");
        assertThat(status(send(put("/api/me/birthday"), asha, Map.of("month", 2, "day", 30)))).isEqualTo(400);
        assertThat(status(send(put("/api/me/birthday"), asha, Map.of("month", 13, "day", 1)))).isEqualTo(400);
        assertThat(status(send(put("/api/me/birthday"), null, Map.of("month", 1, "day", 1)))).isEqualTo(401);
        birthday(asha, 5, 4);
        assertThat(status(send(delete("/api/me/birthday"), asha, null))).isEqualTo(204);
        assertThat(birthday(asha).get("month").isNull()).isTrue();
    }
}
