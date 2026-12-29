package com.scoopydelight.shop;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** One row of JSON in shop_settings, like the theme. Read fresh each time, so a change counts from the next order. */
@Service
public class ShopSettings {
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    ShopSettings(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public ShopConfig current() {
        var rows = jdbc.queryForList("SELECT value FROM shop_settings WHERE name = 'shop'", String.class);
        if (rows.isEmpty()) {
            return ShopConfig.DEFAULT;
        }
        try {
            return json.readValue(rows.getFirst(), ShopConfig.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("The shop settings cannot be read", e);
        }
    }

    void save(ShopConfig config) {
        try {
            jdbc.update("""
                    INSERT INTO shop_settings (name, value) VALUES ('shop', ?)
                    ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = now()""",
                    json.writeValueAsString(config));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
