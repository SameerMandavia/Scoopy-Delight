package com.scoopydelight.catalogue;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class CatalogueTest extends IntegrationTest {

    private ResultActions edit(String token, String id, Map<String, ?> change) throws Exception {
        return mvc.perform(patch("/api/admin/flavours/" + id).header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON).content(body(change)));
    }

    @Test
    void anyoneCanReadTheSeededMenu() throws Exception {
        mvc.perform(get("/api/flavours"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(14))
                .andExpect(jsonPath("$.items[0].id").value("vanilla-bean"))
                .andExpect(jsonPath("$.items[0].price").value(99));
        mvc.perform(get("/api/flavours?size=5&page=2")).andExpect(jsonPath("$.items.length()").value(4));
    }

    @Test
    void onlyAdminsEdit() throws Exception {
        edit(customer("asha@example.com"), "mint-chip", Map.of("price", 1)).andExpect(status().isForbidden());
    }

    @Test
    void priceAndStockChangesAreSavedAndLogged() throws Exception {
        String admin = admin();
        edit(admin, "mint-chip", Map.of("price", 150, "stock", 0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(150))
                .andExpect(jsonPath("$.soldOut").value(true));
        edit(admin, "mint-chip", Map.of("soldOut", false)).andExpect(status().isConflict());
        edit(admin, "mint-chip", Map.of("stock", 5)).andExpect(jsonPath("$.soldOut").value(false));

        mvc.perform(get("/api/admin/activity").header("Authorization", admin))
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.items[0].message").value("Mint Chip stock 0 → 5"))
                .andExpect(jsonPath("$.items[0].actor").value("Shop Admin"));
    }

    @Test
    void badValuesAndUnknownFlavoursAreRejected() throws Exception {
        String admin = admin();
        edit(admin, "mint-chip", Map.of("price", 0)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.price").exists());
        edit(admin, "mint-chip", Map.of("stock", -1)).andExpect(status().isBadRequest());
        edit(admin, "nope", Map.of("price", 10)).andExpect(status().isNotFound());
    }

    @Test
    void resetRestoresDefaults() throws Exception {
        String admin = admin();
        edit(admin, "mint-chip", Map.of("price", 150, "stock", 1));
        mvc.perform(post("/api/admin/flavours/reset").header("Authorization", admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/flavours")).andExpect(jsonPath("$.items[3].price").value(109)).andExpect(jsonPath("$.items[3].stock").value(40));
    }
}
