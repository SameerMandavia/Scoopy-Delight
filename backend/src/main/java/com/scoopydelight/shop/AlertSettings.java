package com.scoopydelight.shop;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** Who gets an email for each order. Not part of ShopConfig, because everybody can read that one. */
@Service
public class AlertSettings {
    private final JdbcTemplate jdbc;

    AlertSettings(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Empty = no emails. */
    public String email() {
        return jdbc.queryForList("SELECT value FROM shop_settings WHERE name = 'order-alert'", String.class).stream().findFirst().orElse("");
    }

    void save(String email) {
        jdbc.update("""
                INSERT INTO shop_settings (name, value) VALUES ('order-alert', ?)
                ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = now()""", email);
    }
}
