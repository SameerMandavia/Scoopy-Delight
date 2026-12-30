package com.scoopydelight.theme;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class ThemeTest extends IntegrationTest {
    private MockHttpServletRequestBuilder with(MockHttpServletRequestBuilder request, String token, Object content) throws Exception {
        return request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body(content));
    }

    @Test
    void adminThemeIsSeenByEveryone() throws Exception {
        var theme = Map.of("mode", "manual", "manual", "diwali", "fallback", "classic",
                "schedule", List.of(Map.of("season", "holi", "start", "03-01", "end", "03-08")));
        mvc.perform(get("/api/theme")).andExpect(status().isNoContent());
        mvc.perform(with(put("/api/admin/theme"), customer("a@x.com"), theme)).andExpect(status().isForbidden());
        String admin = admin();
        mvc.perform(with(put("/api/admin/theme"), admin, theme)).andExpect(status().isNoContent());
        mvc.perform(with(put("/api/admin/theme"), admin, theme)).andExpect(status().isNoContent()); // update, not a second row
        mvc.perform(get("/api/theme")).andExpect(jsonPath("$.manual").value("diwali")).andExpect(jsonPath("$.schedule[0].season").value("holi"));
        mvc.perform(with(put("/api/admin/theme"), admin, Map.of("mode", "weird"))).andExpect(status().isBadRequest());
        mvc.perform(delete("/api/admin/theme").header("Authorization", admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/theme")).andExpect(status().isNoContent());
    }
}
