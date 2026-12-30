package com.scoopydelight.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class NotificationTest extends IntegrationTest {
    private MockHttpServletRequestBuilder with(MockHttpServletRequestBuilder request, String token, Object content) throws Exception {
        return request.header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content(body(content));
    }

    @Test
    void orderingAndStatusChangesNotifyTheCustomer() throws Exception {
        String me = customer("a@x.com");
        var order = Map.of("customerName", "Asha", "phone", "9876543210", "address", "12 Park Street, Pune", "pin", "411001",
                "items", List.of(Map.of("flavourId", "vanilla-bean", "size", "small", "qty", 1)));
        String code = read(mvc.perform(with(post("/api/orders"), me, order).header("Idempotency-Key", UUID.randomUUID()))
                .andExpect(status().isCreated()).andReturn()).get("code").asText();
        mvc.perform(with(patch("/api/admin/orders/status"), admin(), Map.of("codes", List.of(code), "status", "OUT")))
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
