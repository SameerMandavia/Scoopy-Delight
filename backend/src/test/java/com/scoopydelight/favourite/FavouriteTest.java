package com.scoopydelight.favourite;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import org.junit.jupiter.api.Test;

class FavouriteTest extends IntegrationTest {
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
}
