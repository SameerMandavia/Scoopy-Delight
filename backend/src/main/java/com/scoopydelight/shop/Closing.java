package com.scoopydelight.shop;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** The switch for holidays and busy evenings: no deliveries until a time, or until the admin opens again. */
@Service
public class Closing {
    /** until: null = until the admin opens the shop again. */
    public record Closed(String message, Instant until) {
        public boolean covers(Instant time) {
            return until == null || time.isBefore(until);
        }
    }

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final Clock clock;

    Closing(JdbcTemplate jdbc, ObjectMapper json, Clock clock) {
        this.jdbc = jdbc;
        this.json = json;
        this.clock = clock;
    }

    /** Empty when the shop follows its normal hours. A closing whose time is over ends by itself. */
    public Optional<Closed> current() {
        return jdbc.queryForList("SELECT value FROM shop_settings WHERE name = 'closed'", String.class).stream().findFirst()
                .map(this::read).filter(c -> c.covers(clock.instant()));
    }

    private Closed read(String value) {
        try {
            return json.readValue(value, Closed.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("The closing of the shop cannot be read", e);
        }
    }

    void close(Closed closed) {
        try {
            jdbc.update("""
                    INSERT INTO shop_settings (name, value) VALUES ('closed', ?)
                    ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = now()""", json.writeValueAsString(closed));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    void open() {
        jdbc.update("DELETE FROM shop_settings WHERE name = 'closed'");
    }
}
