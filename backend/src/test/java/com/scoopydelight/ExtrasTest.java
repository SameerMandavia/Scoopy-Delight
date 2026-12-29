package com.scoopydelight;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ExtrasTest extends IntegrationTest {
    private MockHttpServletRequestBuilder send(MockHttpServletRequestBuilder request, String token, Object content) throws Exception {
        return request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body(content));
    }

    @Test
    void adminThemeIsSeenByEveryone() throws Exception {
        var theme = Map.of("mode", "manual", "manual", "diwali", "fallback", "classic",
                "schedule", List.of(Map.of("season", "holi", "start", "03-01", "end", "03-08")));
        mvc.perform(get("/api/theme")).andExpect(status().isNoContent());
        mvc.perform(send(put("/api/admin/theme"), customer("a@x.com"), theme)).andExpect(status().isForbidden());
        String admin = admin();
        mvc.perform(send(put("/api/admin/theme"), admin, theme)).andExpect(status().isNoContent());
        mvc.perform(send(put("/api/admin/theme"), admin, theme)).andExpect(status().isNoContent()); // update, not a second row
        mvc.perform(get("/api/theme")).andExpect(jsonPath("$.manual").value("diwali")).andExpect(jsonPath("$.schedule[0].season").value("holi"));
        mvc.perform(send(put("/api/admin/theme"), admin, Map.of("mode", "weird"))).andExpect(status().isBadRequest());
        mvc.perform(delete("/api/admin/theme").header("Authorization", admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/theme")).andExpect(status().isNoContent());
    }

    @Test
    void reviewsNeedALoginAreOnePerFlavourAndMoveTheRating() throws Exception {
        String url = "/api/flavours/vanilla-bean/reviews";
        var review = Map.of("rating", 1, "text", "Not the scoop for me.");
        mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body(review))).andExpect(status().isUnauthorized());
        mvc.perform(send(post(url), admin(), review)).andExpect(status().isForbidden());
        String me = customer("a@x.com");
        String id = read(mvc.perform(send(post(url), me, review)).andExpect(status().isCreated()).andReturn()).get("id").asText();
        mvc.perform(send(post(url), me, review)).andExpect(status().isConflict());
        mvc.perform(send(post(url), me, Map.of("rating", 6, "text", "short"))).andExpect(status().isBadRequest());
        mvc.perform(get(url).header("Authorization", me)).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].mine").value(true));
        mvc.perform(get(url)).andExpect(jsonPath("$.items[0].mine").value(false)).andExpect(jsonPath("$.items[0].userId").doesNotExist());
        mvc.perform(get("/api/flavours")).andExpect(jsonPath("$.items[0].reviews").value(1)).andExpect(jsonPath("$.items[0].rating").value(1.0));
        mvc.perform(delete("/api/reviews/" + id).header("Authorization", customer("b@x.com"))).andExpect(status().isNotFound());
        mvc.perform(delete("/api/reviews/" + id).header("Authorization", me)).andExpect(status().isNoContent());
        mvc.perform(get("/api/flavours")).andExpect(jsonPath("$.items[0].reviews").value(0)).andExpect(jsonPath("$.items[0].rating").value(0.0));
    }

    @Test
    void homePageShowsTheNewestReviewsOfAnyFlavour() throws Exception {
        mvc.perform(get("/api/reviews/recent")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        String me = customer("a@x.com");
        var flavours = List.of("vanilla-bean", "strawberry-swirl", "chocolate-fudge", "mint-chip", "mango-sorbet", "blueberry-bliss", "rose-kulfi");
        for (String f : flavours) {
            mvc.perform(send(post("/api/flavours/" + f + "/reviews"), me, Map.of("rating", 2, "text", "My words about " + f))).andExpect(status().isCreated());
        }
        mvc.perform(get("/api/reviews/recent")).andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].flavourId").value("rose-kulfi")).andExpect(jsonPath("$[0].rating").value(2))
                .andExpect(jsonPath("$[0].userId").doesNotExist());
    }

    @Test
    void favouritesBelongToOneUser() throws Exception {
        String me = customer("a@x.com");
        for (int i = 0; i < 2; i++) {
            mvc.perform(put("/api/me/favourites/mango-sorbet").header("Authorization", me)).andExpect(status().isNoContent());
        }
        mvc.perform(put("/api/me/favourites/nope").header("Authorization", me)).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/favourites").header("Authorization", me)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/me/favourites").header("Authorization", customer("b@x.com"))).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete("/api/me/favourites/mango-sorbet").header("Authorization", me)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me/favourites").header("Authorization", me)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/me/favourites")).andExpect(status().isUnauthorized());
    }

    @Test
    void orderingAndStatusChangesNotifyTheCustomer() throws Exception {
        String me = customer("a@x.com");
        var order = Map.of("customerName", "Asha", "phone", "9876543210", "address", "12 Park Street, Pune", "pin", "411001",
                "items", List.of(Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 1)));
        String code = read(mvc.perform(send(post("/api/orders"), me, order).header("Idempotency-Key", UUID.randomUUID()))
                .andExpect(status().isCreated()).andReturn()).get("code").asText();
        mvc.perform(send(patch("/api/admin/orders/status"), admin(), Map.of("codes", List.of(code), "status", "OUT")))
                .andExpect(status().isOk());
        var list = read(mvc.perform(get("/api/me/notifications").header("Authorization", me)).andReturn());
        assertEquals(2, list.size());
        assertEquals("out", list.get(0).get("status").asText());
        mvc.perform(post("/api/me/notifications/read").header("Authorization", me)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me/notifications").header("Authorization", me)).andExpect(jsonPath("$[0].read").value(true));
        mvc.perform(delete("/api/me/notifications").header("Authorization", me)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me/notifications").header("Authorization", me)).andExpect(jsonPath("$.length()").value(0));
    }
}
