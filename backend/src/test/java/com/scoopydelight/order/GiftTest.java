package com.scoopydelight.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

import com.scoopydelight.IntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

class GiftTest extends IntegrationTest {
    private MvcResult place(String token, Map<String, Object> extra) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Ravi Kumar", "phone", "9876543210", "address", "12 MG Road, Indiranagar",
                "pin", "560038", "items", List.of(Map.of("flavourId", "mint-chip", "size", "small", "qty", 1))));
        cart.putAll(extra);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    private static int status(MvcResult r) {
        return r.getResponse().getStatus();
    }

    private static Map<String, Object> gift(String from, String phone, String message) {
        return Map.of("gift", Map.of("from", from, "phone", phone, "message", message));
    }

    @Test
    void aGiftKeepsTheMessageForTheSenderAndTheShop() throws Exception {
        String asha = customer("asha@example.com");
        MvcResult placed = place(asha, gift("Asha Rao", "9876500000", "  Happy birthday!  "));
        assertThat(status(placed)).isEqualTo(201);
        String code = read(placed).get("code").asText();

        for (String who : List.of(asha, admin())) {
            mvc.perform(get("/api/orders/" + code).header("Authorization", who))
                    .andExpect(jsonPath("$.gift.from").value("Asha Rao")).andExpect(jsonPath("$.gift.phone").value("9876500000"))
                    .andExpect(jsonPath("$.gift.message").value("Happy birthday!"));
        }
        // anyone with only the number
        mvc.perform(get("/api/orders/" + code)).andExpect(jsonPath("$.gift.from").value("Asha"))
                .andExpect(jsonPath("$.gift.phone").doesNotExist()).andExpect(jsonPath("$.gift.message").doesNotExist());
    }

    @Test
    void aGiftNeedsASenderAndAShortMessage() throws Exception {
        assertThat(status(place(null, gift("", "9876500000", "Hi")))).isEqualTo(400);
        assertThat(status(place(null, gift("Asha", "123", "Hi")))).isEqualTo(400);
        assertThat(status(place(null, gift("Asha", "9876500000", "x".repeat(201))))).isEqualTo(400);
        assertThat(read(place(null, gift("Asha", "9876500000", "  "))).at("/gift/message").isNull()).isTrue();
        assertThat(read(place(null, Map.of())).get("gift").isNull()).isTrue();
    }
}
