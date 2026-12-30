package com.scoopydelight.catalogue;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

/** Adding and changing flavours in the admin. */
class FlavourFormTest extends IntegrationTest {
    private static final Map<String, Object> VANILLA = Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 2); // 198 + 49 delivery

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
}
