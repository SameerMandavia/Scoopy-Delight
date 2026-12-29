package com.scoopydelight.activity;

import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/activity")
class ActivityController {
    record Entry(long id, Instant at, String actor, ActivityKind kind, String message) {
    }

    /** For changes that happen only in the browser (theme settings). */
    record NewEntry(@NotBlank @Size(max = 500) String message) {
    }

    private static final String MATCHING = """
             FROM activity_log
            WHERE at >= :since AND at < :until AND (lower(message) LIKE :q OR lower(actor_name) LIKE :q)
              AND kind = coalesce(:kind, kind) AND actor_name = coalesce(:actor, actor_name)""";

    private final JdbcClient db;
    private final ActivityService activity;

    ActivityController(JdbcClient db, ActivityService activity) {
        this.db = db;
        this.activity = activity;
    }

    /** Newest first. */
    @GetMapping
    PageResponse<Entry> list(@RequestParam(required = false) String q, @RequestParam(required = false) ActivityKind kind,
            @RequestParam(required = false) String actor, @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "Asia/Kolkata") String zone, Pageable requested) {
        Pageable page = PageResponse.unsorted(requested);
        var days = Filters.Days.of(from, to, zone);
        var items = matching("SELECT id, at, actor_name, kind, message" + MATCHING + " ORDER BY at DESC, id DESC LIMIT :limit OFFSET :offset", q, kind, actor, days)
                .param("limit", page.getPageSize()).param("offset", page.getOffset())
                .query((rs, n) -> new Entry(rs.getLong("id"), rs.getTimestamp("at").toInstant(), rs.getString("actor_name"),
                        ActivityKind.valueOf(rs.getString("kind")), rs.getString("message")))
                .list();
        return new PageResponse<>(items, page.getPageNumber(), page.getPageSize(),
                matching("SELECT count(*)" + MATCHING, q, kind, actor, days).query(Long.class).single());
    }

    private JdbcClient.StatementSpec matching(String sql, String q, ActivityKind kind, String actor, Filters.Days days) {
        return db.sql(sql).param("q", Filters.like(q)).param("kind", kind == null ? null : kind.name(), java.sql.Types.VARCHAR)
                .param("actor", actor, java.sql.Types.VARCHAR).param("since", days.sinceSql()).param("until", days.untilSql());
    }

    /** Everybody who ever changed something, for the filter. */
    @GetMapping("/people")
    List<String> people() {
        return db.sql("SELECT DISTINCT actor_name FROM activity_log ORDER BY actor_name").query(String.class).list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    void add(@Valid @RequestBody NewEntry body, @AuthenticationPrincipal Jwt jwt) {
        activity.log(CurrentUser.id(jwt), ActivityKind.THEMES, body.message().trim());
    }
}
