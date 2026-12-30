package com.scoopydelight.shop;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.scoopydelight.IntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class ShopTest extends IntegrationTest {
    private ObjectNode shop() throws Exception {
        return (ObjectNode) read(mvc.perform(get("/api/shop")).andExpect(status().isOk()).andReturn());
    }

    private ObjectNode part(JsonNode shop, String name) {
        return (ObjectNode) shop.get(name);
    }

    private ResultActions save(String token, Object shop) throws Exception {
        return mvc.perform(put("/api/admin/shop").header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body(shop)));
    }

    /** A medium vanilla (99) with one topping. */
    private ResultActions buy(int qty) throws Exception {
        return mvc.perform(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("customerName", "Asha", "phone", "9876543210", "address", "12 Rose Lane, Indiranagar", "pin", "560038",
                        "items", List.of(Map.of("flavourId", "vanilla-bean", "size", "medium", "toppings", List.of("nuts"), "qty", qty))))));
    }

    @Test
    void theAdminsContactDetailsAreSeenByEveryone() throws Exception {
        ObjectNode shop = shop();
        assertEquals("", shop.at("/contact/phone").asText());
        part(shop, "contact").put("phone", " +91 80 1234 5678 ").put("instagram", "https://instagram.com/scoopy");
        mvc.perform(put("/api/admin/shop").contentType(MediaType.APPLICATION_JSON).content(body(shop))).andExpect(status().isUnauthorized());
        save(customer("a@x.com"), shop).andExpect(status().isForbidden());
        String admin = admin();
        save(admin, shop).andExpect(status().isOk());
        mvc.perform(get("/api/shop")).andExpect(jsonPath("$.contact.phone").value("+91 80 1234 5678"))
                .andExpect(jsonPath("$.contact.instagram").value("https://instagram.com/scoopy")).andExpect(jsonPath("$.prices.deliveryFee").value(49));
        mvc.perform(get("/api/admin/activity").header("Authorization", admin)).andExpect(jsonPath("$.items[1].message").value("Phone empty → +91 80 1234 5678"));
    }

    @Test
    void ordersUseTheAdminsPrices() throws Exception {
        buy(1).andExpect(jsonPath("$.subtotal").value(99 + 40 + 20)).andExpect(jsonPath("$.delivery").value(49));
        ObjectNode shop = shop();
        part(shop, "prices").put("medium", 50).put("topping", 25).put("deliveryFee", 30).put("freeDeliveryAbove", 200);
        save(admin(), shop).andExpect(status().isOk());
        buy(1).andExpect(jsonPath("$.subtotal").value(99 + 50 + 25)).andExpect(jsonPath("$.delivery").value(30)).andExpect(jsonPath("$.total").value(204));
        buy(2).andExpect(jsonPath("$.subtotal").value(348)).andExpect(jsonPath("$.delivery").value(0));
    }

    @Test
    void openingHoursDecideWhenPeopleCanOrder() throws Exception {
        String admin = admin();
        ObjectNode shop = shop();
        ObjectNode hours = part(shop, "hours");
        for (String day : List.of("weekday", "saturday", "sunday")) { // it is 12:00
            ((ObjectNode) hours.get(day)).put("open", "13:30").put("close", "16:45");
        }
        save(admin, shop).andExpect(status().isOk());
        buy(1).andExpect(status().isConflict());
        JsonNode times = read(mvc.perform(get("/api/slots")).andExpect(jsonPath("$.openNow").value(false)).andReturn());
        assertEquals(4, times.get("slots").size()); // 14:00 and 15:00, today and tomorrow

        for (String day : List.of("weekday", "saturday", "sunday")) {
            hours.putNull(day);
        }
        save(admin, shop).andExpect(status().isOk());
        mvc.perform(get("/api/slots")).andExpect(status().isOk()).andExpect(jsonPath("$.openNow").value(false)).andExpect(jsonPath("$.slots.length()").value(0));
        buy(1).andExpect(status().isConflict());
    }

    @Test
    void wrongValuesAreRefused() throws Exception {
        String admin = admin();
        for (String[] bad : new String[][] {{"contact", "phone", "call me"}, {"contact", "email", "nobody"}, {"contact", "instagram", "javascript:alert(1)"}}) {
            ObjectNode shop = shop();
            part(shop, bad[0]).put(bad[1], bad[2]);
            save(admin, shop).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors['" + bad[0] + "." + bad[1] + "']").exists());
        }
        for (Integer amount : new Integer[] {-1, 1000000, null}) {
            ObjectNode shop = shop();
            part(shop, "prices").put("deliveryFee", amount);
            save(admin, shop).andExpect(status().isBadRequest());
        }
        for (String[] times : new String[][] {{"22:00", "11:00"}, {"11:00", "11:00"}, {"11:00", "24:00"}, {"soon", "22:00"}}) {
            ObjectNode shop = shop();
            ((ObjectNode) shop.at("/hours/sunday")).put("open", times[0]).put("close", times[1]);
            save(admin, shop).andExpect(status().isBadRequest());
        }
        save(admin, Map.of()).andExpect(status().isBadRequest());
    }
}
