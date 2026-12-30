package com.scoopydelight.address;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.fasterxml.jackson.databind.JsonNode;
import com.scoopydelight.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AddressTest extends IntegrationTest {
    private static Map<String, Object> address(String label, boolean isDefault) {
        return Map.of("label", label, "customerName", "Asha Rao", "phone", "9876543210",
                "address", "12 MG Road, Indiranagar", "pin", "560001", "isDefault", isDefault);
    }

    private JsonNode call(MockHttpServletRequestBuilder request, String token, Object body, int expected) throws Exception {
        request.header("Authorization", token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body(body));
        }
        var result = mvc.perform(request).andReturn();
        assertThat(result.getResponse().getStatus()).as(result.getResponse().getContentAsString()).isEqualTo(expected);
        return read(result);
    }

    @Test
    void thereIsAlwaysExactlyOneDefault() throws Exception {
        String asha = customer("asha@example.com");
        call(post("/api/me/addresses"), asha, address("Home", false), 201); // the first is the default anyway
        JsonNode list = call(post("/api/me/addresses"), asha, address("Office", true), 201);
        assertThat(list.findValuesAsText("label")).containsExactly("Office", "Home");
        assertThat(list.findValuesAsText("isDefault")).containsExactly("true", "false");

        long home = list.get(1).get("id").asLong();
        list = call(put("/api/me/addresses/" + home), asha, address("My home", true), 200);
        assertThat(list.findValuesAsText("label")).containsExactly("My home", "Office");
        assertThat(list.findValuesAsText("isDefault")).containsExactly("true", "false");

        list = call(delete("/api/me/addresses/" + home), asha, null, 200);
        assertThat(list.findValuesAsText("isDefault")).containsExactly("true");
    }

    @Test
    void nobodyCanTouchAnotherPersonsAddress() throws Exception {
        String asha = customer("asha@example.com");
        String ravi = customer("ravi@example.com");
        long id = call(post("/api/me/addresses"), asha, address("Home", true), 201).get(0).get("id").asLong();
        assertThat(call(get("/api/me/addresses"), ravi, null, 200)).isEmpty();
        call(put("/api/me/addresses/" + id), ravi, address("Mine now", true), 404);
        call(delete("/api/me/addresses/" + id), ravi, null, 404);
        assertThat(call(get("/api/me/addresses"), asha, null, 200).findValuesAsText("label")).containsExactly("Home");
        assertThat(mvc.perform(get("/api/me/addresses")).andReturn().getResponse().getStatus()).isEqualTo(401);
    }

    @Test
    void badAddressesAndTooManyAreRefused() throws Exception {
        String asha = customer("asha@example.com");
        var bad = new java.util.HashMap<>(address("Home", true));
        bad.put("phone", "12345");
        call(post("/api/me/addresses"), asha, bad, 400);
        for (int i = 0; i < 10; i++) {
            call(post("/api/me/addresses"), asha, address("Place " + i, false), 201);
        }
        call(post("/api/me/addresses"), asha, address("One more", false), 409);
    }
}
