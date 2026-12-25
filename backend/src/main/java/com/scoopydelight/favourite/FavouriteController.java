package com.scoopydelight.favourite;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** A list of (user, flavour) pairs. PUT and DELETE can be repeated safely. */
@RestController
@RequestMapping("/api/me/favourites")
class FavouriteController {
    private final JdbcTemplate jdbc;

    FavouriteController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    List<String> list(@AuthenticationPrincipal Jwt jwt) {
        return jdbc.queryForList("SELECT flavour_id FROM favourites WHERE user_id = ? ORDER BY created_at, flavour_id",
                String.class, CurrentUser.id(jwt));
    }

    @PutMapping("/{flavourId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@PathVariable String flavourId, @AuthenticationPrincipal Jwt jwt) {
        Integer known = jdbc.queryForObject("SELECT count(*) FROM flavours WHERE id = ?", Integer.class, flavourId);
        if (known == null || known == 0) {
            throw ApiException.notFound("No such flavour.");
        }
        jdbc.update("INSERT INTO favourites (user_id, flavour_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
                CurrentUser.id(jwt), flavourId);
    }

    @DeleteMapping("/{flavourId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@PathVariable String flavourId, @AuthenticationPrincipal Jwt jwt) {
        jdbc.update("DELETE FROM favourites WHERE user_id = ? AND flavour_id = ?", CurrentUser.id(jwt), flavourId);
    }
}
