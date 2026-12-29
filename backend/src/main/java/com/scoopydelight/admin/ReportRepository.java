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
    record Point(Instant at, long total, long orders) {
    }

    /** Money given away: by coupons and by points. */
    record Savings(long coupons, long points) {
    }

    /** daysLeft: how long the stock lasts at the speed of the last 7 days; null when nothing was sold. */
    record LowStock(String id, String name, int stock, Integer daysLeft) {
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
                        SELECT date_trunc(:unit, placed_at, :zone) AS bucket, sum(total) AS total, count(*) AS orders
                          FROM orders
                         WHERE placed_at >= :from AND status <> 'CANCELLED'
                         GROUP BY bucket
                         ORDER BY bucket""")
                .param("unit", unit).param("zone", zone).param("from", Timestamp.from(from))
                .query((rs, n) -> new Point(rs.getTimestamp("bucket").toInstant(), rs.getLong("total"), rs.getLong("orders")))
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

    /**
     * One row per flavour in every order. A sundae has no flavour_id but a list like "mint-chip,rose-kulfi":
     * unnest turns that list into rows, so its scoops count for their flavours.
     */
    private static final String UNITS = """
            WITH units AS (
                SELECT coalesce(i.flavour_id, scoop.id) AS flavour_id, i.qty
                  FROM order_items i
                  JOIN orders o ON o.id = i.order_id
                  LEFT JOIN LATERAL unnest(string_to_array(i.scoops, ',')) AS scoop(id) ON i.flavour_id IS NULL
                 WHERE o.placed_at >= :from AND o.status <> 'CANCELLED' AND (:samples OR NOT o.sample))
            """;

    List<TopFlavour> topFlavours(Instant from) {
        return db.sql(UNITS + """
                        SELECT f.name, sum(u.qty) AS sold
                          FROM units u
                          JOIN flavours f ON f.id = u.flavour_id
                         GROUP BY f.name
                         ORDER BY sold DESC, f.name
                         LIMIT 5""")
                .param("samples", true)
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new TopFlavour(rs.getString("name"), rs.getLong("sold")))
                .list();
    }

    /** Few left, or gone within two days at the speed of the last 7 days. Sample orders never touched stock, so they do not count. */
    List<LowStock> lowStock(int few, Instant weekAgo) {
        return db.sql(UNITS + """
                        , week AS (SELECT flavour_id, sum(qty) AS sold FROM units GROUP BY flavour_id)
                        SELECT f.id, f.name, f.stock, floor(f.stock * 7.0 / w.sold)::int AS days_left
                          FROM flavours f
                          LEFT JOIN week w ON w.flavour_id = f.id
                         WHERE f.stock <= :few OR f.stock * 7.0 / w.sold < 2
                         ORDER BY f.stock, days_left NULLS LAST, f.name""")
                .param("samples", false).param("few", few).param("from", Timestamp.from(weekAgo))
                .query((rs, n) -> new LowStock(rs.getString("id"), rs.getString("name"), rs.getInt("stock"),
                        rs.getObject("days_left", Integer.class)))
                .list();
    }

    Savings savings(Instant from) {
        return db.sql("""
                        SELECT coalesce(sum(discount), 0) AS coupons, coalesce(sum(points_used), 0) AS points
                          FROM orders WHERE placed_at >= :from AND status <> 'CANCELLED'""")
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new Savings(rs.getLong("coupons"), rs.getLong("points")))
                .single();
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

    long userCount(String like) {
        return db.sql("SELECT count(*) FROM users u WHERE " + NAMED).param("q", like).query(Long.class).single();
    }

    private static final String NAMED = "(lower(u.name) LIKE :q OR lower(u.email) LIKE :q)";

    /** LEFT JOIN keeps users with no orders; count(o.id) then gives them 0. */
    List<Customer> customers(String like, int limit, long offset) {
        return db.sql("""
                        SELECT u.id, u.name, u.email, u.role, u.created_at, count(o.id) AS orders
                          FROM users u
                          LEFT JOIN orders o ON o.user_id = u.id
                         WHERE\s""" + NAMED + """

                         GROUP BY u.id
                         ORDER BY u.created_at DESC, u.id
                         LIMIT :limit OFFSET :offset""")
                .param("q", like)
                .param("limit", limit).param("offset", offset)
                .query((rs, n) -> new Customer(rs.getObject("id", UUID.class), rs.getString("name"), rs.getString("email"),
                        Role.valueOf(rs.getString("role")), rs.getTimestamp("created_at").toInstant(), rs.getLong("orders")))
                .list();
    }
}
