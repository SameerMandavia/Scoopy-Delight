package com.scoopydelight.review;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ReviewTest extends IntegrationTest {
    private MockHttpServletRequestBuilder with(MockHttpServletRequestBuilder request, String token, Object content) throws Exception {
        return request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body(content));
    }

    @Test
    void reviewsNeedALoginAreOnePerFlavourAndMoveTheRating() throws Exception {
        String url = "/api/flavours/vanilla-bean/reviews";
        var review = Map.of("rating", 1, "text", "Not the scoop for me.");
        mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body(review))).andExpect(status().isUnauthorized());
        mvc.perform(with(post(url), admin(), review)).andExpect(status().isForbidden());
        String me = customer("a@x.com");
        String id = read(mvc.perform(with(post(url), me, review)).andExpect(status().isCreated()).andReturn()).get("id").asText();
        mvc.perform(with(post(url), me, review)).andExpect(status().isConflict());
        mvc.perform(with(post(url), me, Map.of("rating", 6, "text", "short"))).andExpect(status().isBadRequest());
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
            mvc.perform(with(post("/api/flavours/" + f + "/reviews"), me, Map.of("rating", 2, "text", "My words about " + f))).andExpect(status().isCreated());
        }
        mvc.perform(get("/api/reviews/recent")).andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].flavourId").value("rose-kulfi")).andExpect(jsonPath("$[0].rating").value(2))
                .andExpect(jsonPath("$[0].userId").doesNotExist());
    }
}
