package com.scoopydelight.activity;

import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Reads the activity log for the admin's list. Writing goes through {@link ActivityService}. */
@Repository
class ActivitySearch {
    record Entry(long id, Instant at, String actor, ActivityKind kind, String message) {
    }

    private static final String MATCHING = """
             FROM activity_log
            WHERE at >= :since AND at < :until AND (lower(message) LIKE :q OR lower(actor_name) LIKE :q)
              AND kind = coalesce(:kind, kind) AND actor_name = coalesce(:actor, actor_name)""";

    private final JdbcClient db;

    ActivitySearch(JdbcClient db) {
        this.db = db;
    }

    /** Newest first. */
    PageResponse<Entry> search(String q, ActivityKind kind, String actor, Filters.Days days, Pageable page) {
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

    /** Everybody who ever changed something. */
    List<String> people() {
        return db.sql("SELECT DISTINCT actor_name FROM activity_log ORDER BY actor_name").query(String.class).list();
    }
}
