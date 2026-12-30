package com.scoopydelight.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class OrderTest extends IntegrationTest {

    private static Map<String, Object> item(String flavour, String size, int qty) {
        return Map.of("flavourId", flavour, "size", size, "qty", qty);
    }

    @SafeVarargs
    private Map<String, Object> cart(Map<String, Object>... items) {
        var cart = new HashMap<String, Object>();
        cart.put("customerName", "Asha Rao");
        cart.put("phone", "9876543210");
        cart.put("address", "12 MG Road, Indiranagar");
        cart.put("pin", "560001");
        cart.put("items", List.of(items));
        return cart;
    }

    private MvcResult place(String token, UUID key, Map<String, Object> cart) throws Exception {
        var request = post("/api/orders").header("Idempotency-Key", key)
                .contentType(MediaType.APPLICATION_JSON).content(body(cart));
        if (token != null) {
            request.header("Authorization", token);
        }
        return mvc.perform(request).andReturn();
    }

    private JsonNode order(String token, Map<String, Object> cart) throws Exception {
        MvcResult result = place(token, UUID.randomUUID(), cart);
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(201);
        return read(result);
    }

    private int stockOf(String flavour) {
        return jdbc.queryForObject("select stock from flavours where id = ?", Integer.class, flavour);
    }

    private int orderCount() {
        return jdbc.queryForObject("select count(*) from orders", Integer.class);
    }

    private void setStatus(String admin, String code, String next, int expected) throws Exception {
        mvc.perform(patch("/api/admin/orders/status").header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("codes", List.of(code), "status", next)))).andExpect(status().is(expected));
    }

    @Test
    void theServerWorksOutEveryPriceAndTakesStock() throws Exception {
        var sundae = Map.<String, Object>of("flavourId", "custom-sundae", "size", "medium", "qty", 1,
                "scoops", List.of("vanilla-bean", "strawberry-swirl"), "toppings", List.of("nuts"));
        var cart = cart(item("chocolate-fudge", "large", 2), sundae);
        cart.put("coupon", "scoop10");

        JsonNode placed = order(null, cart);

        // fudge (119+80) x2 = 398, sundae 104+40+20 = 164, subtotal 562, -56, free delivery
        assertThat(placed.get("subtotal").asInt()).isEqualTo(562);
        assertThat(placed.get("discount").asInt()).isEqualTo(56);
        assertThat(placed.get("delivery").asInt()).isZero();
        assertThat(placed.get("total").asInt()).isEqualTo(506);
        assertThat(placed.get("status").asText()).isEqualTo("PLACED");
        assertThat(stockOf("chocolate-fudge")).isEqualTo(38);
        assertThat(stockOf("vanilla-bean")).isEqualTo(39);
    }

    @Test
    void badCartsAreRejectedAndNothingChanges() throws Exception {
        for (var cart : List.of(
                cart(item("nope", "small", 1)),
                cart(item("mint-chip", "giant", 1)),
                cart(item("mint-chip", "small", 99)),
                cart(item("custom-sundae", "large", 1)))) {
            assertThat(place(null, UUID.randomUUID(), cart).getResponse().getStatus()).isEqualTo(400);
        }
        var coupon = cart(item("mint-chip", "small", 1));
        coupon.put("coupon", "FREE100");
        assertThat(place(null, UUID.randomUUID(), coupon).getResponse().getStatus()).isEqualTo(400);
        var price = cart(item("mint-chip", "small", 1));
        price.put("expectedTotal", 1);
        assertThat(place(null, UUID.randomUUID(), price).getResponse().getStatus()).isEqualTo(409);
        assertThat(orderCount()).isZero();
        assertThat(stockOf("mint-chip")).isEqualTo(40);
    }

    @Test
    void oneShortItemRollsTheWholeOrderBack() throws Exception {
        jdbc.update("update flavours set stock = 1 where id = 'rose-kulfi'");
        var result = place(null, UUID.randomUUID(), cart(item("mint-chip", "small", 1), item("rose-kulfi", "small", 2)));
        assertThat(result.getResponse().getStatus()).isEqualTo(409);
        assertThat(orderCount()).isZero();
        assertThat(stockOf("mint-chip")).isEqualTo(40);
    }

    /** Runs the calls at the same moment and returns their HTTP statuses, sorted. */
    private List<Integer> together(List<UUID> keys, Map<String, Object> cart) throws Exception {
        return together(null, keys, cart);
    }

    private List<Integer> together(String token, List<UUID> keys, Map<String, Object> cart) throws Exception {
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(keys.size())) {
            var futures = keys.stream().map(key -> pool.submit(() -> {
                start.await();
                return place(token, key, cart).getResponse().getStatus();
            })).toList();
            start.countDown();
            var statuses = new java.util.ArrayList<Integer>();
            for (var f : futures) {
                statuses.add(f.get());
            }
            return statuses.stream().sorted().toList();
        }
    }

    @Test
    void twoBuyersOfTheLastScoopOnlyOneWins() throws Exception {
        jdbc.update("update flavours set stock = 1 where id = 'rose-kulfi'");
        var statuses = together(List.of(UUID.randomUUID(), UUID.randomUUID()), cart(item("rose-kulfi", "small", 1)));
        assertThat(statuses).containsExactly(201, 409);
        assertThat(stockOf("rose-kulfi")).isZero();
        assertThat(orderCount()).isEqualTo(1);
    }

    @Test
    void aDoubleSubmitMakesOneOrder() throws Exception {
        UUID key = UUID.randomUUID();
        var statuses = together(List.of(key, key, key), cart(item("mint-chip", "small", 1)));
        assertThat(statuses).containsExactly(200, 200, 201);
        assertThat(orderCount()).isEqualTo(1);
        assertThat(stockOf("mint-chip")).isEqualTo(39);
        assertThat(place(null, key, cart(item("mint-chip", "small", 2))).getResponse().getStatus()).isEqualTo(422);
    }

    @Test
    void aSundaeComesInAConeOrACup() throws Exception {
        var sundae = new HashMap<String, Object>(Map.of("flavourId", "custom-sundae", "size", "small", "qty", 1, "scoops", List.of("mint-chip")));
        JsonNode cone = order(null, cart(sundae));                      // an old app does not send it
        assertThat(cone.at("/items/0/vessel").asText()).isEqualTo("cone");
        sundae.put("vessel", "cup");
        JsonNode cup = order(null, cart(sundae));
        assertThat(cup.at("/items/0/vessel").asText()).isEqualTo("cup");
        assertThat(cup.get("total")).isEqualTo(cone.get("total"));       // same price
        mvc.perform(get("/api/orders/" + cup.get("code").asText())).andExpect(jsonPath("$.items[0].vessel").value("cup"));

        sundae.put("vessel", "bucket");
        assertThat(place(null, UUID.randomUUID(), cart(sundae)).getResponse().getStatus()).isEqualTo(400);
        var flavour = new HashMap<>(item("mint-chip", "small", 1));
        flavour.put("vessel", "cup");                                    // only sundaes have the choice
        assertThat(order(null, cart(flavour)).at("/items/0/vessel").asText()).isEqualTo("cone");
    }

    @Test
    void peopleSeeOnlyWhatTheyShould() throws Exception {
        String asha = customer("asha@example.com");
        String code = order(asha, cart(item("mint-chip", "small", 1))).get("code").asText();

        mvc.perform(get("/api/orders/mine").header("Authorization", asha)).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get("/api/orders/mine").header("Authorization", customer("ravi@example.com"))).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get("/api/orders/mine")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/orders/" + code).header("Authorization", asha)).andExpect(jsonPath("$.address").value("12 MG Road, Indiranagar"));
        mvc.perform(get("/api/orders/" + code.toLowerCase()))
                .andExpect(jsonPath("$.customerName").value("Asha"))
                .andExpect(jsonPath("$.address").doesNotExist() )
                .andExpect(jsonPath("$.phone").doesNotExist());
        mvc.perform(get("/api/orders/SD00000000")).andExpect(status().isNotFound());
        assertThat(place(admin(), UUID.randomUUID(), cart(item("mint-chip", "small", 1))).getResponse().getStatus()).isEqualTo(403);
    }

    @Test
    void adminMovesAnOrderAlongAndCancellingPutsStockBack() throws Exception {
        String admin = admin();
        String code = order(null, cart(item("mint-chip", "small", 3))).get("code").asText();

        setStatus(admin, code, "PREPARING", 200);
        mvc.perform(get("/api/orders/" + code)).andExpect(jsonPath("$.status").value("PREPARING"));
        setStatus(admin, code, "CANCELLED", 200);
        assertThat(stockOf("mint-chip")).isEqualTo(40);
        setStatus(admin, code, "CANCELLED", 200);   // again: no second restock
        setStatus(admin, code, "DELIVERED", 409);
        assertThat(stockOf("mint-chip")).isEqualTo(40);
        setStatus(customer("asha@example.com"), code, "DELIVERED", 403);
    }

    @Test
    void searchCsvAndReports() throws Exception {
        String admin = admin();
        var cart = cart(item("mint-chip", "small", 2));
        cart.put("customerName", "=HYPERLINK(1)");
        order(null, cart);
        order(customer("asha@example.com"), cart(item("rose-kulfi", "small", 1)));

        mvc.perform(get("/api/admin/orders?q=asha&status=PLACED").header("Authorization", admin)).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get("/api/admin/orders?q=%25").header("Authorization", admin)).andExpect(jsonPath("$.total").value(0));
        String csv = mvc.perform(get("/api/admin/orders/export").header("Authorization", admin))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).contains("Order no.", "\"'=HYPERLINK(1)\"", "2x Mint Chip");

        mvc.perform(get("/api/admin/reports/overview").header("Authorization", admin))
                .andExpect(jsonPath("$.statusCounts.PLACED").value(2))
                .andExpect(jsonPath("$.points[0].total").value(445))   // 267 + 178
                .andExpect(jsonPath("$.topFlavours[0].name").value("Mint Chip"))
                .andExpect(jsonPath("$.customers").value(1));
        mvc.perform(get("/api/admin/customers").header("Authorization", admin))
                .andExpect(jsonPath("$.items[0].orders").value(1))
                .andExpect(jsonPath("$.items[1].orders").value(0));
    }

    @Test
    void sampleOrdersCanBeAddedAndRemoved() throws Exception {
        String admin = admin();
        mvc.perform(post("/api/admin/sample-orders").header("Authorization", admin)).andExpect(status().isCreated());
        assertThat(orderCount()).isEqualTo(24);
        assertThat(stockOf("vanilla-bean")).isEqualTo(40);
        JsonNode list = read(mvc.perform(get("/api/admin/orders?size=50").header("Authorization", admin)).andReturn()).get("items");
        assertThat(list.findValuesAsText("status")).contains("PLACED", "PREPARING", "OUT", "DELIVERED", "CANCELLED");
        assertThat(list.findValuesAsText("vessel")).contains("cone", "cup");
        for (JsonNode o : list) { // the same sums as a real order
            int sum = 0;
            for (JsonNode item : o.get("items")) {
                sum += item.get("unit").asInt() * item.get("qty").asInt();
            }
            assertThat(o.get("subtotal").asInt()).isEqualTo(sum);
            assertThat(java.time.Instant.parse(o.get("placedAt").asText())).isBefore(java.time.Instant.now());
        }
        // vanilla 99, rose 129, mint 109: average 112, large +80, two toppings +40
        assertThat(list.get(0).get("items").get(0).get("unit").asInt()).isEqualTo(232);
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/admin/sample-orders")
                .header("Authorization", admin)).andExpect(status().isNoContent());
        assertThat(orderCount()).isZero();
    }

    private JsonNode lastSlot() throws Exception {
        JsonNode slots = read(mvc.perform(get("/api/slots")).andExpect(status().isOk()).andReturn()).get("slots");
        return slots.get(slots.size() - 1);
    }

    @Test
    void aSlotNeverTakesMoreOrdersThanItsLimit() throws Exception {
        String start = lastSlot().get("start").asText();
        int limit = lastSlot().get("left").asInt();
        jdbc.update("insert into delivery_slots values (?::timestamptz, ?)", start, limit - 1); // one place left
        var cart = cart(item("mint-chip", "small", 1));
        cart.put("slotStart", start);

        assertThat(together(List.of(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID()), cart)).containsExactly(201, 409, 409);
        assertThat(lastSlot().get("left").asInt()).isZero();
        assertThat(orderCount()).isEqualTo(1);
        assertThat(stockOf("mint-chip")).isEqualTo(39);

        String code = jdbc.queryForObject("select code from orders", String.class);
        mvc.perform(get("/api/orders/" + code)).andExpect(jsonPath("$.slotStart").value(start));
        String admin = admin();
        setStatus(admin, code, "CANCELLED", 200);
        setStatus(admin, code, "CANCELLED", 200); // the place comes back once
        assertThat(lastSlot().get("left").asInt()).isEqualTo(1);
    }

    @Test
    void madeUpDeliveryTimesAreRefused() throws Exception {
        for (String start : List.of("2020-01-01T06:00:00Z", "2099-01-01T06:00:00Z", lastSlot().get("start").asText().replace(":30:00Z", ":31:00Z"))) {
            var cart = cart(item("mint-chip", "small", 1));
            cart.put("slotStart", start);
            assertThat(place(null, UUID.randomUUID(), cart).getResponse().getStatus()).as(start).isEqualTo(409);
        }
        assertThat(orderCount()).isZero();
    }

    private JsonNode points(String token) throws Exception {
        return read(mvc.perform(get("/api/me/points").header("Authorization", token)).andExpect(status().isOk()).andReturn());
    }

    private void givePoints(String email, int points) {
        jdbc.update("update users set points = ? where email = ?", points, email);
    }

    @Test
    void pointsAreEarnedOnceWhenDelivered() throws Exception {
        String asha = customer("asha@example.com");
        String admin = admin();
        var cart = cart(item("mint-chip", "small", 3)); // 327, coupon -33 = 294, +49 delivery
        cart.put("coupon", "SCOOP10");
        String code = order(asha, cart).get("code").asText();
        assertThat(points(asha).get("balance").asInt()).isZero();

        setStatus(admin, code, "DELIVERED", 200);
        assertThat(points(asha).get("balance").asInt()).isEqualTo(29);
        setStatus(admin, code, "OUT", 200);        // the admin clicked the wrong order and corrects it
        setStatus(admin, code, "DELIVERED", 200);
        assertThat(points(asha).get("balance").asInt()).isEqualTo(29);
        assertThat(points(asha).get("history")).hasSize(1);

        setStatus(admin, code, "OUT", 200);
        setStatus(admin, code, "CANCELLED", 200);  // never delivered after all
        assertThat(points(asha).get("balance").asInt()).isZero();
        assertThat(points(asha).get("history").findValuesAsText("kind")).containsExactly("REMOVED", "EARNED");
    }

    @Test
    void pointsPayUpToHalfAndComeBackWhenCancelled() throws Exception {
        String asha = customer("asha@example.com");
        givePoints("asha@example.com", 100);
        var cart = cart(item("mint-chip", "small", 1)); // 109
        cart.put("usePoints", true);
        cart.put("expectedTotal", 104);

        JsonNode placed = order(asha, cart);
        assertThat(placed.get("pointsUsed").asInt()).isEqualTo(54);
        assertThat(placed.get("total").asInt()).isEqualTo(104); // 109 - 54 + 49
        assertThat(points(asha).get("balance").asInt()).isEqualTo(46);

        setStatus(admin(), placed.get("code").asText(), "CANCELLED", 200);
        assertThat(points(asha).get("balance").asInt()).isEqualTo(100);
        assertThat(place(null, UUID.randomUUID(), cart).getResponse().getStatus()).isEqualTo(400); // guests have none
    }

    @Test
    void theSamePointsCannotBeSpentTwice() throws Exception {
        String asha = customer("asha@example.com");
        givePoints("asha@example.com", 40);
        var cart = cart(item("mint-chip", "small", 1));
        cart.put("usePoints", true);
        cart.put("expectedTotal", 118); // 109 - 40 + 49

        // a double click is one order and both answers are fine; two real orders fight and one is told the price changed
        UUID key = UUID.randomUUID();
        assertThat(together(asha, List.of(key, key, key), cart)).containsExactly(200, 200, 201);
        assertThat(points(asha).get("balance").asInt()).isZero();
        givePoints("asha@example.com", 40);
        assertThat(together(asha, List.of(UUID.randomUUID(), UUID.randomUUID()), cart)).containsExactly(201, 409);
        assertThat(points(asha).get("balance").asInt()).isZero();
        assertThat(orderCount()).isEqualTo(2);
    }

    private int saveCoupon(String token, String code, Map<String, Object> rules) throws Exception {
        return mvc.perform(post("/api/admin/coupons").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("code", code, "rules", rules)))).andReturn().getResponse().getStatus();
    }

    @Test
    void couponRulesAreEnforcedByTheServer() throws Exception {
        String admin = admin();
        assertThat(saveCoupon(admin, "big20", Map.of("percent", 20, "active", true, "minOrder", 200))).isEqualTo(201);
        assertThat(saveCoupon(admin, "BIG20", Map.of("percent", 20, "active", true, "minOrder", 0))).isEqualTo(409);
        assertThat(saveCoupon(admin, "OLD", Map.of("percent", 20, "active", true, "minOrder", 0, "expiresOn", "2020-01-01"))).isEqualTo(400);
        assertThat(saveCoupon(admin, "ALL", Map.of("percent", 100, "active", true, "minOrder", 0))).isEqualTo(400);
        assertThat(saveCoupon(customer("asha@example.com"), "MINE", Map.of("percent", 90, "active", true, "minOrder", 0))).isEqualTo(403);
        mvc.perform(get("/api/coupons/big20")).andExpect(jsonPath("$.percent").value(20)).andExpect(jsonPath("$.used").doesNotExist());

        var small = cart(item("mint-chip", "small", 1)); // 109: below the minimum
        small.put("coupon", "BIG20");
        assertThat(place(null, UUID.randomUUID(), small).getResponse().getStatus()).isEqualTo(400);
        var enough = cart(item("mint-chip", "small", 2));
        enough.put("coupon", "BIG20");
        assertThat(order(null, enough).get("discount").asInt()).isEqualTo(44);

        for (String change : List.of("expires_on = current_date - 2", "expires_on = null, active = false")) {
            jdbc.execute("update coupons set " + change + " where code = 'BIG20'");
            assertThat(place(null, UUID.randomUUID(), enough).getResponse().getStatus()).as(change).isEqualTo(400);
            mvc.perform(get("/api/coupons/BIG20")).andExpect(status().isBadRequest());
        }
    }

    @Test
    void theLastCouponUseGoesToOneOrderAndComesBackWhenCancelled() throws Exception {
        String admin = admin();
        saveCoupon(admin, "ONCE", Map.of("percent", 50, "active", true, "minOrder", 0, "usageLimit", 1));
        var cart = cart(item("mint-chip", "small", 1));
        cart.put("coupon", "ONCE");

        assertThat(together(List.of(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID()), cart)).containsExactly(201, 409, 409);
        assertThat(stockOf("mint-chip")).isEqualTo(39);
        mvc.perform(get("/api/coupons/ONCE")).andExpect(status().isConflict());
        // editing keeps the count
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/admin/coupons/ONCE").header("Authorization", admin)
                .contentType(MediaType.APPLICATION_JSON).content(body(Map.of("percent", 40, "active", true, "minOrder", 0, "usageLimit", 1))))
                .andExpect(jsonPath("$.percent").value(40)).andExpect(jsonPath("$.used").value(1));

        setStatus(admin, jdbc.queryForObject("select code from orders", String.class), "CANCELLED", 200);
        order(null, cart);
    }

    @Test
    void theDashboardCountsSundaeScoopsAndWarnsBeforeStockRunsOut() throws Exception {
        String admin = admin();
        var sundae = Map.<String, Object>of("flavourId", "custom-sundae", "size", "medium", "qty", 3,
                "scoops", List.of("mint-chip", "rose-kulfi"));
        var cart = cart(sundae, item("mint-chip", "small", 10), item("mint-chip", "medium", 10));
        cart.put("coupon", "SCOOP10");
        int discount = order(null, cart).get("discount").asInt();
        jdbc.update("update flavours set stock = 3 where id = 'mango-sorbet'"); // few left, never sold

        // mint chip: 23 sold, 17 left = 5 days, so no warning yet
        var report = read(mvc.perform(get("/api/admin/reports/overview").header("Authorization", admin)).andReturn());
        assertThat(report.at("/topFlavours/0/name").asText()).isEqualTo("Mint Chip");
        assertThat(report.at("/topFlavours/0/sold").asInt()).isEqualTo(23);
        assertThat(report.at("/topFlavours/1/name").asText()).isEqualTo("Rose Kulfi");
        assertThat(report.at("/points/0/orders").asInt()).isEqualTo(1);
        assertThat(report.at("/savings/coupons").asInt()).isEqualTo(discount);
        assertThat(report.get("lowStock").findValuesAsText("id")).containsExactly("mango-sorbet");
        assertThat(report.at("/lowStock/0/daysLeft").isNull()).isTrue();

        jdbc.update("update order_items set qty = 10");
        jdbc.update("insert into order_items (order_id, flavour_id, name, unit_price, size, qty) select order_id, 'mint-chip', 'Mint Chip', 1, 'small', 10 from order_items, generate_series(1, 2)");
        jdbc.update("update flavours set stock = 20 where id = 'mint-chip'"); // 90 sold in a week, 20 left = 1 day
        report = read(mvc.perform(get("/api/admin/reports/overview").header("Authorization", admin)).andReturn());
        assertThat(report.at("/lowStock/1/id").asText()).isEqualTo("mint-chip");
        assertThat(report.at("/lowStock/1/daysLeft").asInt()).isEqualTo(1);
    }

    @Test
    void whenTheShopIsClosedOnlyALaterTimeWorks() throws Exception {
        var cart = cart(item("mint-chip", "small", 1));
        UUID key = UUID.randomUUID();
        assertThat(place(null, key, cart).getResponse().getStatus()).isEqualTo(201);

        clock.setHour(3);
        mvc.perform(get("/api/slots")).andExpect(jsonPath("$.openNow").value(false));
        assertThat(place(null, UUID.randomUUID(), cart).getResponse().getStatus()).isEqualTo(409);
        assertThat(place(null, key, cart).getResponse().getStatus()).isEqualTo(200); // a retry of the earlier order still gets its answer
        assertThat(stockOf("mint-chip")).isEqualTo(39);

        cart.put("slotStart", lastSlot().get("start").asText());
        order(null, cart);
    }
}
