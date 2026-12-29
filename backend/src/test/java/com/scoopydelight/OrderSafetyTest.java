package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Delivery area, coupons for chosen flavours, the shop's order emails, and customers cancelling their own order. */
class OrderSafetyTest extends IntegrationTest {
    private static final Map<String, Object> VANILLA = Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 2); // 198
    private static final Map<String, Object> KULFI = Map.of("flavourId", "rose-kulfi", "size", "small", "qty", 1); // 129

    private MvcResult send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        if (token != null) {
            request.header("Authorization", token);
        }
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(body(body))).andReturn();
    }

    private JsonNode ok(MvcResult result) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isBetween(200, 201);
        return read(result);
    }

    private String refused(MvcResult result, int status) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(status);
        return read(result).path("detail").asText();
    }

    private static Map<String, Object> cart(Map<String, Object> more, List<?> items) {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Asha Rao", "phone", "9876543210", "address", "12 MG Road, Indiranagar", "pin", "560038", "items", items));
        cart.putAll(more);
        return cart;
    }

    private MvcResult buy(String token, UUID key, Map<String, Object> cart) throws Exception {
        return send(post("/api/orders").header("Idempotency-Key", key), token, cart);
    }

    private MvcResult buy(Map<String, Object> more, Object... items) throws Exception {
        return buy(null, UUID.randomUUID(), cart(more, List.of(items)));
    }

    private MvcResult cancel(String token, String code, UUID key) throws Exception {
        return send(post("/api/orders/" + code + "/cancel"), token, key == null ? Map.of() : Map.of("key", key));
    }

    private void status(String admin, String code, String next) throws Exception {
        ok(send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(code), "status", next)));
    }

    private int number(String sql) {
        return jdbc.queryForObject(sql, Integer.class);
    }

    private MvcResult area(String admin, List<String> pins) throws Exception {
        ObjectNode shop = (ObjectNode) read(mvc.perform(get("/api/shop")).andReturn());
        shop.set("delivery", json.valueToTree(Map.of("pins", pins)));
        return send(put("/api/admin/shop"), admin, shop);
    }

    private Map<String, Object> rules(List<String> categories, List<String> flavours) {
        return Map.of("percent", 10, "active", true, "minOrder", 0, "categories", categories, "flavours", flavours);
    }

    private MvcResult coupon(String admin, String code, List<String> categories, List<String> flavours) throws Exception {
        return send(post("/api/admin/coupons"), admin, Map.of("code", code, "rules", rules(categories, flavours)));
    }

    private List<String> activity(String admin) throws Exception {
        return read(mvc.perform(get("/api/admin/activity").header("Authorization", admin)).andReturn()).findValuesAsText("message");
    }

    @Test
    void onlyThePinCodesOfTheDeliveryAreaCanOrder() throws Exception {
        ok(buy(Map.of("pin", "110001"), VANILLA)); // no area yet: everywhere
        String admin = admin();
        assertThat(ok(area(admin, List.of("560038", "560001", "560038"))).at("/delivery/pins").toString()).isEqualTo("[\"560038\",\"560001\"]");
        ok(buy(Map.of(), VANILLA));
        assertThat(refused(buy(Map.of("pin", "110001"), VANILLA), 400)).isEqualTo("Sorry, we do not deliver to PIN code 110001.");
        assertThat(number("select count(*) from orders")).isEqualTo(2);
        assertThat(activity(admin)).contains("Delivery PIN codes added: 560038, 560001", "Delivery area everywhere → only the PIN codes");

        refused(area(admin, List.of("56003")), 400);
        refused(area(admin, List.of("060038")), 400);
        ok(area(admin, List.of()));
        ok(buy(Map.of("pin", "110001"), VANILLA));
    }

    @Test
    void shopDetailsSavedBeforeThereWasAnAreaStillWork() throws Exception {
        String old = "{\"contact\":{\"address\":\"\",\"phone\":\"\",\"email\":\"\",\"instagram\":\"\",\"facebook\":\"\",\"x\":\"\"},\"prices\":{\"deliveryFee\":30,\"freeDeliveryAbove\":499,\"medium\":40,\"large\":80,\"topping\":20},"
                + "\"hours\":{\"weekday\":{\"open\":\"11:00\",\"close\":\"22:00\"},\"saturday\":{\"open\":\"11:00\",\"close\":\"22:00\"},\"sunday\":{\"open\":\"11:00\",\"close\":\"22:00\"}}}";
        jdbc.update("insert into shop_settings (name, value) values ('shop', ?)", old);
        assertThat(ok(mvc.perform(get("/api/shop")).andReturn()).at("/delivery/pins")).isEmpty();
        assertThat(ok(buy(Map.of("pin", "110001"), VANILLA)).get("delivery").asInt()).isEqualTo(30);
    }

    @Test
    void aCouponCanBeForSomeCategoriesOrFlavoursOnly() throws Exception {
        String admin = admin();
        ok(coupon(admin, "KULFI10", List.of("Kulfi"), List.of()));
        ok(coupon(admin, "ROSE10", List.of(), List.of("rose-kulfi")));
        var pair = Map.<String, Object>of("flavourId", "custom-sundae", "size", "medium", "qty", 1, "scoops", List.of("rose-kulfi", "kesar-pista-kulfi")); // 134 + 40
        var mixed = Map.<String, Object>of("flavourId", "custom-sundae", "size", "medium", "qty", 1, "scoops", List.of("rose-kulfi", "vanilla-bean"));

        var part = ok(buy(Map.of("coupon", "kulfi10"), VANILLA, KULFI));
        assertThat(part.get("subtotal").asInt()).isEqualTo(327);
        assertThat(part.get("discount").asInt()).isEqualTo(13); // 10% of 129, not of 327
        assertThat(ok(buy(Map.of("coupon", "KULFI10"), pair)).get("discount").asInt()).isEqualTo(17);
        assertThat(ok(buy(Map.of("coupon", "ROSE10"), pair, KULFI)).get("discount").asInt()).isEqualTo(13);
        assertThat(ok(buy(Map.of("coupon", "SCOOP10"), VANILLA, KULFI)).get("discount").asInt()).isEqualTo(33);
        for (var nothing : List.of(VANILLA, mixed)) {
            assertThat(refused(buy(Map.of("coupon", "KULFI10"), nothing), 400)).isEqualTo("This coupon does not work for the items in your cart.");
        }
        assertThat(ok(mvc.perform(get("/api/coupons/ROSE10")).andReturn()).get("flavours").toString()).isEqualTo("[\"rose-kulfi\"]");
    }

    @Test
    void theAdminCanChangeWhatACouponIsFor() throws Exception {
        String admin = admin();
        ok(coupon(admin, "KULFI10", List.of("Kulfi"), List.of()));
        ok(send(put("/api/admin/coupons/KULFI10"), admin, rules(List.of(), List.of("rose-kulfi", "mint-chip"))));
        ok(send(put("/api/admin/coupons/KULFI10"), admin, rules(List.of(), List.of())));
        assertThat(activity(admin)).contains("New coupon KULFI10, 10% off Kulfi", "KULFI10 works on Kulfi → Rose Kulfi, Mint Chip", "KULFI10 works on Rose Kulfi, Mint Chip → all items");
        refused(coupon(admin, "BAD1", List.of("Kulfi"), List.of("mint-chip")), 400);
        refused(coupon(admin, "BAD2", List.of("Pizza"), List.of()), 400);
        refused(coupon(admin, "BAD3", List.of(), List.of("nope")), 400);
    }

    @Test
    void theShopGetsAnEmailForEachNewOrder() throws Exception {
        ok(buy(Map.of(), VANILLA));
        assertThat(mailer.next(1)).isNull(); // off until the admin enters an address

        String admin = admin();
        refused(send(put("/api/admin/order-alert"), customer("a@x.com"), Map.of("email", "me@x.com")), 403);
        refused(send(put("/api/admin/order-alert"), admin, Map.of("email", "me@x.com, you@x.com")), 400);
        assertThat(ok(send(put("/api/admin/order-alert"), admin, Map.of("email", " shop@example.com "))).toString()).isEqualTo("{\"email\":\"shop@example.com\",\"canSend\":true}");
        assertThat(read(mvc.perform(get("/api/shop")).andReturn()).toString()).doesNotContain("shop@example.com");

        UUID key = UUID.randomUUID();
        var cart = cart(Map.of(), List.of(VANILLA));
        String code = ok(buy(null, key, cart)).get("code").asText();
        ok(buy(null, key, cart)); // the same order sent again
        var mail = mailer.next(10);
        assertThat(mail.to()).isEqualTo("shop@example.com");
        assertThat(mail.subject()).isEqualTo("New order " + code + ", ₹247");
        assertThat(mail.text()).contains("2 x Vanilla Bean (small)", "PIN code: 560038", "/admin?tab=orders&q=" + code).doesNotContain("9876543210", "MG Road");
        assertThat(mailer.next(1)).isNull();

        refused(buy(Map.of("pin", "1"), VANILLA), 400);
        assertThat(mailer.next(1)).isNull();
        ok(cancel(null, code, key));
        ok(cancel(null, code, key));
        assertThat(mailer.next(10).subject()).isEqualTo("Cancelled: order " + code);
        assertThat(mailer.next(1)).isNull();

        mailer.ready = false;
        assertThat(ok(mvc.perform(get("/api/admin/order-alert").header("Authorization", admin)).andReturn()).get("canSend").asBoolean()).isFalse();
        ok(buy(Map.of(), VANILLA));
        assertThat(mailer.next(1)).isNull();
    }

    @Test
    void aCustomerCanCancelAndEverythingGoesBack() throws Exception {
        String asha = customer("asha@example.com"), other = customer("other@example.com"), admin = admin();
        String earned = ok(buy(asha, UUID.randomUUID(), cart(Map.of(), List.of(VANILLA)))).get("code").asText();
        status(admin, earned, "DELIVERED"); // 19 points
        String slot = read(mvc.perform(get("/api/slots")).andReturn()).at("/slots/0/start").asText();
        var order = ok(buy(asha, UUID.randomUUID(), cart(Map.of("coupon", "SCOOP10", "usePoints", true, "slotStart", slot), List.of(VANILLA))));
        String code = order.get("code").asText();
        assertThat(order.get("pointsUsed").asInt()).isEqualTo(19);
        assertThat(number("select used from coupons where code = 'SCOOP10'")).isEqualTo(1);
        assertThat(number("select sum(booked)::int from delivery_slots")).isEqualTo(1);

        assertThat(refused(cancel(null, code, null), 403)).isEqualTo("Only the person who ordered can cancel this order.");
        refused(cancel(other, code, UUID.randomUUID()), 403);
        var done = ok(cancel(asha, code, null));
        assertThat(done.get("status").asText()).isEqualTo("CANCELLED");
        assertThat(done.get("cancelledByCustomer").asBoolean()).isTrue();
        ok(cancel(asha, code, null)); // a second tap gives nothing back twice
        assertThat(number("select stock from flavours where id = 'vanilla-bean'")).isEqualTo(38);
        assertThat(number("select used from coupons where code = 'SCOOP10'")).isZero();
        assertThat(number("select coalesce(sum(booked), 0)::int from delivery_slots")).isZero();
        assertThat(read(mvc.perform(get("/api/me/points").header("Authorization", asha)).andReturn()).get("balance").asInt()).isEqualTo(19);
    }

    @Test
    void aGuestNeedsTheKeyOfTheBrowserThatOrdered() throws Exception {
        UUID key = UUID.randomUUID();
        String code = ok(buy(null, key, cart(Map.of(), List.of(KULFI)))).get("code").asText();
        refused(cancel(null, code, null), 403);
        refused(cancel(null, code, UUID.randomUUID()), 403);
        assertThat(read(mvc.perform(get("/api/orders/" + code)).andReturn()).toString()).doesNotContain(key.toString());
        ok(cancel(null, code.toLowerCase(), key));
        assertThat(number("select stock from flavours where id = 'rose-kulfi'")).isEqualTo(40);
        refused(cancel(null, "SDNOTHERE1", key), 404);
    }

    @Test
    void onceTheShopStartsTheCustomerCannotCancel() throws Exception {
        String admin = admin();
        UUID key = UUID.randomUUID();
        String code = ok(buy(null, key, cart(Map.of(), List.of(KULFI)))).get("code").asText();
        status(admin, code, "PREPARING");
        refused(cancel(null, code, key), 409);
        assertThat(number("select stock from flavours where id = 'rose-kulfi'")).isEqualTo(39);
        status(admin, code, "CANCELLED");
        assertThat(ok(cancel(null, code, key)).get("cancelledByCustomer").asBoolean()).isFalse(); // it was the shop
        assertThat(number("select stock from flavours where id = 'rose-kulfi'")).isEqualTo(40);
    }

    @Test
    void shopAndCustomerAtTheSameMomentGiveBackOnlyOnce() throws Exception {
        String admin = admin();
        for (int round = 0; round < 5; round++) {
            UUID key = UUID.randomUUID();
            String code = ok(buy(null, key, cart(Map.of(), List.of(KULFI)))).get("code").asText();
            var start = new CountDownLatch(1);
            try (var pool = Executors.newFixedThreadPool(3)) {
                Callable<Integer> customer = () -> { start.await(); return cancel(null, code, key).getResponse().getStatus(); };
                Callable<Integer> shop = () -> { start.await(); return send(patch("/api/admin/orders/status"), admin, Map.of("codes", List.of(code), "status", "CANCELLED")).getResponse().getStatus(); };
                var all = List.of(pool.submit(customer), pool.submit(customer), pool.submit(shop));
                start.countDown();
                for (var one : all) {
                    assertThat(one.get()).isEqualTo(200);
                }
            }
            assertThat(number("select stock from flavours where id = 'rose-kulfi'")).isEqualTo(40);
        }
    }
}
