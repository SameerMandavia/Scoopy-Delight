package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** New flavours, closing the shop for a while, logins for the kitchen, and the Reports page. */
class ShopToolsTest extends IntegrationTest {
    private static final Map<String, Object> VANILLA = Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 2); // 198 + 49 delivery

    private MvcResult send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        if (token != null) {
            request.header("Authorization", token);
        }
        return mvc.perform(body == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(body(body))).andReturn();
    }

    private JsonNode ok(MvcResult result) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isBetween(200, 204);
        return result.getResponse().getContentAsString().isEmpty() ? null : read(result);
    }

    private String refused(MvcResult result, int status) throws Exception {
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(status);
        return read(result).path("detail").asText();
    }

    private MvcResult buy(String token, Map<String, Object> more, Map<String, Object> item) throws Exception {
        var cart = new HashMap<String, Object>(Map.of("customerName", "Asha Rao", "phone", "9876543210", "address", "12 MG Road, Indiranagar", "pin", "560038", "items", List.of(item)));
        cart.putAll(more);
        return send(post("/api/orders").header("Idempotency-Key", UUID.randomUUID()), token, cart);
    }

    private static Map<String, Object> flavour(Object... changes) {
        var form = new HashMap<String, Object>(Map.of("name", "Café Mocha", "nameHi", "कैफ़े मोका", "category", "Chocolate", "description", "Coffee and dark chocolate.",
                "color", "#6B4433", "vegan", false, "eggless", true, "nutFree", true, "price", 149));
        form.put("stock", 12);
        for (int i = 0; i < changes.length; i += 2) {
            form.put((String) changes[i], changes[i + 1]);
        }
        return form;
    }

    private static byte[] picture(String format, int width) throws Exception {
        var out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, 60, BufferedImage.TYPE_INT_RGB), format, out);
        return out.toByteArray();
    }

    private JsonNode onMenu(String id) throws Exception {
        for (JsonNode f : ok(mvc.perform(get("/api/flavours")).andReturn()).get("items")) {
            if (f.get("id").asText().equals(id)) {
                return f;
            }
        }
        return null;
    }

    private List<String> activity(String admin) throws Exception {
        return read(send(get("/api/admin/activity"), admin, null)).findValuesAsText("message");
    }

    private String kitchen(String admin) throws Exception {
        ok(send(post("/api/admin/staff"), admin, Map.of("name", "Ravi", "email", "ravi@example.com", "password", "Kitchen123")));
        return bearer(login("ravi@example.com", "Kitchen123"));
    }

    // ---- flavours

    @Test
    void aNewFlavourIsOnTheMenuWithItsPhotoAndCanBeBought() throws Exception {
        String admin = admin();
        byte[] photo = picture("jpg", 80);
        JsonNode made = ok(send(post("/api/admin/flavours"), admin, flavour("photo", photo)));
        assertThat(made.get("id").asText()).isEqualTo("cafe-mocha");

        JsonNode f = onMenu("cafe-mocha");
        assertThat(f.get("name").asText()).isEqualTo("Café Mocha");
        assertThat(f.get("nameHi").asText()).isEqualTo("कैफ़े मोका");
        assertThat(f.get("vegan").asBoolean()).isFalse();
        assertThat(f.get("nutFree").asBoolean()).isTrue();
        assertThat(f.get("color").asText()).isEqualTo("#6b4433");
        var image = mvc.perform(get(f.get("image").asText())).andReturn().getResponse();
        assertThat(image.getStatus()).isEqualTo(200);
        assertThat(image.getContentType()).isEqualTo("image/jpeg");
        assertThat(image.getHeader("Cache-Control")).contains("immutable");
        assertThat(image.getContentAsByteArray()).isEqualTo(photo);

        ok(buy(null, Map.of(), Map.of("flavourId", "cafe-mocha", "size", "small", "qty", 2)));
        assertThat(onMenu("cafe-mocha").get("stock").asInt()).isEqualTo(10);
        assertThat(activity(admin)).contains("Added the flavour Café Mocha for ₹149");
        assertThat(refused(mvc.perform(get("/api/photos/" + UUID.randomUUID() + ".jpg")).andReturn(), 404)).isNotBlank();
    }

    @Test
    void aFlavourNeedsItsAllergyAnswersAndANameOfItsOwn() throws Exception {
        String admin = admin();
        for (String answer : List.of("vegan", "eggless", "nutFree")) {
            assertThat(read(send(post("/api/admin/flavours"), admin, flavour(answer, null))).at("/errors/" + answer).asText()).contains("allergies");
        }
        assertThat(refused(send(post("/api/admin/flavours"), admin, flavour("vegan", true, "eggless", false)), 400)).contains("no egg");
        assertThat(refused(send(post("/api/admin/flavours"), admin, flavour("name", "mint chip")), 409)).contains("already a flavour");
        refused(send(post("/api/admin/flavours"), admin, flavour("category", "Soup")), 400);
        refused(send(post("/api/admin/flavours"), admin, flavour("color", "red")), 400);
        refused(send(post("/api/admin/flavours"), admin, flavour("price", null)), 400);
        refused(send(post("/api/admin/flavours"), admin, flavour("stock", null)), 400);
        assertThat(refused(send(post("/api/admin/flavours"), admin, flavour("photo", "hello".getBytes())), 400)).contains("not a JPEG");
        refused(send(post("/api/admin/flavours"), admin, flavour("photo", picture("png", 80))), 400);
        refused(send(post("/api/admin/flavours"), admin, flavour("photo", picture("jpg", 2100))), 400);
        assertThat(refused(send(post("/api/admin/flavours"), admin, flavour("photo", Arrays.copyOf(picture("jpg", 80), 600_001))), 400)).contains("too large");
        refused(send(post("/api/admin/flavours"), customer("asha@example.com"), flavour()), 403);
        refused(send(post("/api/admin/flavours"), null, flavour()), 401);
        assertThat(jdbc.queryForObject("select count(*) from flavours", Integer.class)).isEqualTo(14);
    }

    @Test
    void idsStayShortUniqueAndAwayFromTheSundae() throws Exception {
        String admin = admin();
        assertThat(ok(send(post("/api/admin/flavours"), admin, flavour("name", "Custom Sundae"))).get("id").asText()).isEqualTo("custom-sundae-2");
        assertThat(ok(send(post("/api/admin/flavours"), admin, flavour("name", "Mint, Chip!"))).get("id").asText()).isEqualTo("mint-chip-2");
        assertThat(ok(send(post("/api/admin/flavours"), admin, flavour("name", "आम"))).get("id").asText()).isEqualTo("flavour");
        assertThat(ok(send(post("/api/admin/flavours"), admin, flavour("name", "A very long name, with so many words in it to read"))).get("id").asText().length()).isLessThanOrEqualTo(40);
    }

    @Test
    void editingKeepsPriceStockAndAddress() throws Exception {
        String admin = admin();
        ok(send(post("/api/admin/flavours"), admin, flavour("photo", picture("jpg", 80))));
        String first = onMenu("cafe-mocha").get("image").asText();
        ok(send(put("/api/admin/flavours/cafe-mocha"), admin, flavour("name", "Mocha", "nutFree", false, "price", 1, "stock", 0)));
        JsonNode f = onMenu("cafe-mocha");
        assertThat(f.get("name").asText()).isEqualTo("Mocha");
        assertThat(f.get("nutFree").asBoolean()).isFalse();
        assertThat(f.get("price").asInt()).isEqualTo(149);
        assertThat(f.get("stock").asInt()).isEqualTo(12);
        assertThat(f.get("image").asText()).isEqualTo(first); // no photo sent: the old one stays
        assertThat(activity(admin)).contains("Café Mocha name Café Mocha → Mocha", "Café Mocha nut-free yes → no");

        ok(send(put("/api/admin/flavours/cafe-mocha"), admin, flavour("name", "Mocha", "nutFree", false, "photo", picture("jpg", 90))));
        assertThat(onMenu("cafe-mocha").get("image").asText()).isNotEqualTo(first);
        refused(mvc.perform(get(first)).andReturn(), 404);
        refused(send(put("/api/admin/flavours/nothing"), admin, flavour()), 404);
        assertThat(refused(send(put("/api/admin/flavours/cafe-mocha"), admin, flavour("name", "Rose Kulfi")), 409)).contains("already");
    }

    @Test
    void aFlavourOffTheMenuCannotBeBoughtAndCanComeBack() throws Exception {
        String admin = admin();
        ok(send(patch("/api/admin/flavours/vanilla-bean"), admin, Map.of("hidden", true)));
        assertThat(onMenu("vanilla-bean").get("hidden").asBoolean()).isTrue(); // old orders still need its name
        assertThat(refused(buy(null, Map.of(), VANILLA), 409)).contains("Vanilla Bean");
        assertThat(refused(buy(null, Map.of(), Map.of("flavourId", "custom-sundae", "size", "medium", "scoops", List.of("mint-chip", "vanilla-bean"), "qty", 1)), 409)).contains("Vanilla Bean");
        ok(send(patch("/api/admin/flavours/vanilla-bean"), admin, Map.of("hidden", false)));
        ok(buy(null, Map.of(), VANILLA));
        assertThat(activity(admin)).contains("Vanilla Bean on the menu → taken off the menu", "Vanilla Bean off the menu → back on the menu");
    }

    // ---- closing the shop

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
        refused(send(put("/api/admin/shop/closed"), kitchen(admin), Map.of()), 403);
        ok(buy(null, Map.of(), VANILLA));
    }

    // ---- kitchen logins

    @Test
    void aKitchenLoginSeesOrdersWithoutCustomersOrPrices() throws Exception {
        String admin = admin();
        String cook = kitchen(admin);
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
        String cook = kitchen(admin);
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
        kitchen(admin);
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

    // ---- reports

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
