package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.net.URI;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Values no page of ours sends. They must get a clear 4xx, never a 500 and never a wrong "it worked". */
class BadInputTest extends IntegrationTest {
    private void refused(int status, MockHttpServletRequestBuilder request, String token, Object content) throws Exception {
        if (token != null) {
            request.header("Authorization", token);
        }
        if (content != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body(content));
        }
        var result = mvc.perform(request).andReturn();
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(status);
        assertThat(read(result).get("detail").asText()).isNotBlank();
    }

    @Test
    void theInvisibleNulCharacterIsRefusedEverywhere() throws Exception {
        String me = customer("a@x.com");
        refused(400, post("/api/auth/signup").with(csrf()), null, Map.of("name", "As\0ha", "email", "b@x.com", "password", "Secret123"));
        refused(400, post("/api/flavours/mint-chip/reviews"), me, Map.of("rating", 5, "text", "long enough \0 text"));
        refused(400, post("/api/me/addresses"), me, Map.of("label", "Home", "customerName", "Asha", "phone", "9876543210", "address", "12 Rose\0 Lane, City", "pin", "560038"));
        refused(400, get(URI.create("/api/admin/orders?q=a%00b")), admin(), null);
    }

    @Test
    void impossibleNumbersDatesAndZonesAreRefused() throws Exception {
        String admin = admin();
        refused(400, patch("/api/admin/flavours/mint-chip"), admin, Map.of("price", 99.5));
        for (String list : List.of("orders", "activity", "customers")) {
            refused(400, get("/api/admin/" + list + "?page=2147483647"), admin, null);
        }
        refused(400, get(URI.create("/api/admin/reports/overview?from=%2B999999999-12-31T23:59:59Z")), admin, null);
        for (String zone : List.of("UTC%2B5", "%2B05:30", "Mars/Base", "SystemV/EST5")) {
            refused(400, get(URI.create("/api/admin/reports/overview?zone=" + zone)), admin, null);
            refused(400, get(URI.create("/api/admin/orders/export?zone=" + zone)), admin, null);
        }
        var rules = Map.of("percent", 10, "active", true, "minOrder", 0, "expiresOn", "+999999999-12-31");
        refused(400, post("/api/admin/coupons"), admin, Map.of("code", "FARAWAY", "rules", rules));
        refused(400, put("/api/admin/coupons/SCOOP10"), admin, rules);
    }

    @Test
    void aThemeMustExistAndSoMustItsDays() throws Exception {
        String admin = admin();
        refused(400, put("/api/admin/theme"), admin, Map.of("mode", "auto", "manual", "zzz", "fallback", "classic", "schedule", List.of()));
        for (String day : List.of("99-99", "02-30", "04-31", "00-10")) {
            refused(400, put("/api/admin/theme"), admin, Map.of("mode", "auto", "manual", "classic", "fallback", "classic",
                    "schedule", List.of(Map.of("season", "diwali", "start", day, "end", "11-12"))));
        }
    }

    @Test
    void unknownThingsAreNotFound() throws Exception {
        refused(404, get("/api/flavours/nope/reviews"), null, null);
        refused(404, delete("/api/me/addresses/999999"), customer("a@x.com"), null);
    }
}
