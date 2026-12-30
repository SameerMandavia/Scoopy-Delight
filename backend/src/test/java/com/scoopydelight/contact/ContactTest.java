package com.scoopydelight.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.scoopydelight.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class ContactTest extends IntegrationTest {
    private int send(String name, String email, String message) throws Exception {
        return mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON)
                .content(body(Map.of("name", name, "email", email, "message", message)))).andReturn().getResponse().getStatus();
    }

    @Test
    void aGuestsMessageReachesTheAdminOnly() throws Exception {
        assertEquals(201, send(" Asha ", "asha@example.com", "Do you cater for birthdays?"));
        assertEquals(201, send("Ravi", "ravi@example.com", "Forty cups for Friday, please."));
        mvc.perform(get("/api/admin/messages")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/messages").header("Authorization", customer("a@x.com"))).andExpect(status().isForbidden());

        String admin = admin();
        var list = read(mvc.perform(get("/api/admin/messages").header("Authorization", admin))
                .andExpect(jsonPath("$.total").value(2)).andExpect(jsonPath("$.items[0].name").value("Ravi"))
                .andExpect(jsonPath("$.items[1].name").value("Asha")).andReturn()).get("items");
        String ravi = "/api/admin/messages/" + list.get(0).get("id").asLong();
        mvc.perform(patch(ravi).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON).content("{\"done\":true}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/messages/open").header("Authorization", admin)).andExpect(jsonPath("$.count").value(1));
        mvc.perform(get("/api/admin/messages").header("Authorization", admin)) // done ones go to the end
                .andExpect(jsonPath("$.items[0].name").value("Asha")).andExpect(jsonPath("$.items[1].done").value(true));
        mvc.perform(delete(ravi).header("Authorization", admin)).andExpect(status().isNoContent());
        mvc.perform(delete(ravi).header("Authorization", admin)).andExpect(status().isNotFound());
        mvc.perform(patch(ravi).header("Authorization", admin).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void badMessagesAndFloodsAreRefused() throws Exception {
        assertEquals(400, send(" ", "asha@example.com", "Do you cater for birthdays?"));
        assertEquals(400, send("Asha", "not-an-email", "Do you cater for birthdays?"));
        assertEquals(400, send("Asha", "asha@example.com", "   short   "));
        assertEquals(400, send("Asha", "asha@example.com", "x".repeat(1001)));
        mvc.perform(post("/api/contact").contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isBadRequest());
        for (int i = 0; i < 5; i++) {
            assertEquals(201, send("Asha", "asha@example.com", "Hello, message number " + i));
        }
        assertEquals(429, send("Asha", "asha@example.com", "One more message, please"));
        assertEquals(200, login("admin@scoopy.demo", "test-only-Admin1").getResponse().getStatus());
    }
}
