package com.scoopydelight.admin;

import com.scoopydelight.auth.Role;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Reports are plain SQL: the database adds up, the app never loads every order. */
@Repository
class ReportRepository {
    record Point(Instant at, long total) {
    }

    record TopFlavour(String name, long sold) {
    }

    record Customer(UUID id, String name, String email, Role role, Instant createdAt, long orders) {
    }

    private final JdbcClient db;

    ReportRepository(JdbcClient db) {
        this.db = db;
    }

    /** Revenue per hour or day, cut in the shop's time zone. */
    List<Point> revenue(Instant from, String unit, String zone) {
        return db.sql("""
                        SELECT date_trunc(:unit, placed_at, :zone) AS bucket, sum(total) AS total
                          FROM orders
                         WHERE placed_at >= :from AND status <> 'CANCELLED'
                         GROUP BY bucket
                         ORDER BY bucket""")
                .param("unit", unit).param("zone", zone).param("from", Timestamp.from(from))
                .query((rs, n) -> new Point(rs.getTimestamp("bucket").toInstant(), rs.getLong("total")))
                .list();
    }

    Map<String, Long> statusCounts(Instant from) {
        var counts = new LinkedHashMap<String, Long>();
        db.sql("SELECT status, count(*) AS n FROM orders WHERE placed_at >= :from GROUP BY status")
                .param("from", Timestamp.from(from))
                .query(rs -> {
                    counts.put(rs.getString("status"), rs.getLong("n"));
                });
        return counts;
    }

    List<TopFlavour> topFlavours(Instant from) {
        return db.sql("""
                        SELECT i.name, sum(i.qty) AS sold
                          FROM order_items i
                          JOIN orders o ON o.id = i.order_id
                         WHERE o.placed_at >= :from AND o.status <> 'CANCELLED'
                         GROUP BY i.name
                         ORDER BY sold DESC, i.name
                         LIMIT 5""")
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new TopFlavour(rs.getString("name"), rs.getLong("sold")))
                .list();
    }

    Instant firstOrderAt() {
        return db.sql("SELECT min(placed_at) AS first FROM orders")
                .query((rs, n) -> rs.getTimestamp("first") == null ? null : rs.getTimestamp("first").toInstant())
                .list().stream().filter(java.util.Objects::nonNull).findFirst().orElse(null);
    }

    boolean hasSamples() {
        return db.sql("SELECT EXISTS (SELECT 1 FROM orders WHERE sample)").query(Boolean.class).single();
    }

    long customerCount() {
        return db.sql("SELECT count(*) FROM users WHERE role = 'CUSTOMER'").query(Long.class).single();
    }

    long userCount() {
        return db.sql("SELECT count(*) FROM users").query(Long.class).single();
    }

    /** LEFT JOIN keeps users with no orders; count(o.id) then gives them 0. */
    List<Customer> customers(int limit, long offset) {
        return db.sql("""
                        SELECT u.id, u.name, u.email, u.role, u.created_at, count(o.id) AS orders
                          FROM users u
                          LEFT JOIN orders o ON o.user_id = u.id
                         GROUP BY u.id
                         ORDER BY u.created_at DESC, u.id
                         LIMIT :limit OFFSET :offset""")
                .param("limit", limit).param("offset", offset)
                .query((rs, n) -> new Customer(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("email"),
                        Role.valueOf(rs.getString("role")), rs.getTimestamp("created_at").toInstant(), rs.getLong("orders")))
                .list();
    }
}
