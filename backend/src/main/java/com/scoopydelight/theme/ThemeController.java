package com.scoopydelight.theme;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The site theme every visitor sees. One row of JSON, so plain SQL is enough here (no entity). */
@RestController
class ThemeController {
    /** The themes in frontend/src/shared/data/seasons.js. A frontend test fails when the two lists differ. */
    private static final String ID = "classic|summer|diwali|rainy|christmas|winter|holi|pongal|navratri|ganesh|raksha|eid|tricolour";
    /** Month-day that exists: 02-29 is fine, 02-30 and 04-31 are not. */
    private static final String DAY = "(0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|02-(0[1-9]|[12]\\d)";

    record Window(@NotNull @Pattern(regexp = ID) String season, @NotNull @Pattern(regexp = DAY) String start,
            @NotNull @Pattern(regexp = DAY) String end) {
    }

    record ThemeConfig(@NotNull @Pattern(regexp = "auto|manual") String mode, @NotNull @Pattern(regexp = ID) String manual,
            @NotNull @Pattern(regexp = ID) String fallback, @NotNull @Size(max = 50) List<@NotNull @Valid Window> schedule) {
    }

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    ThemeController(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    /** 204 means "never set": the browser then follows its built-in calendar. */
    @GetMapping("/api/theme")
    ResponseEntity<String> get() {
        List<String> rows = jdbc.queryForList("SELECT value FROM shop_settings WHERE name = 'theme'", String.class);
        return rows.isEmpty() ? ResponseEntity.noContent().build()
                : ResponseEntity.ok().header("Content-Type", "application/json").body(rows.get(0));
    }

    @PutMapping("/api/admin/theme")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void save(@Valid @RequestBody ThemeConfig config) throws JsonProcessingException {
        // "upsert": insert the row, or update it when it is already there
        jdbc.update("""
                INSERT INTO shop_settings (name, value) VALUES ('theme', ?)
                ON CONFLICT (name) DO UPDATE SET value = excluded.value, updated_at = now()""",
                json.writeValueAsString(config));
    }

    @DeleteMapping("/api/admin/theme")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset() {
        jdbc.update("DELETE FROM shop_settings WHERE name = 'theme'");
    }
}
