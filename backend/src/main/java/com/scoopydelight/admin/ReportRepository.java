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

    /** day: 1 = Monday. */
    record Busy(int day, int hour, long orders, long total) {
    }

    /** customers: everybody who ordered. returning: those who had ordered before, or ordered twice. */
    record Loyalty(long customers, long returning, long total, long returningTotal) {
    }

    /** All orders of a returning customer, not only those in the range. */
    record Regular(String name, boolean account, long orders, long total, Instant lastAt) {
    }

    /** code: null = all birthday treats together, because each has its own code. */
    record CouponResult(String code, long orders, long discount, long total) {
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
                         WHERE NOT f.hidden AND (f.stock <= :few OR f.stock * 7.0 / w.sold < 2)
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

    /** When people want their ice cream: a booked order counts at its delivery time. */
    List<Busy> busy(Instant from, String zone) {
        return db.sql("""
                        SELECT extract(isodow FROM at)::int AS day, extract(hour FROM at)::int AS hour, count(*) AS orders, sum(total) AS total
                          FROM (SELECT coalesce(slot_start, placed_at) AT TIME ZONE :zone AS at, total
                                  FROM orders WHERE placed_at >= :from AND status <> 'CANCELLED') o
                         GROUP BY day, hour
                         ORDER BY day, hour""")
                .param("zone", zone).param("from", Timestamp.from(from))
                .query((rs, n) -> new Busy(rs.getInt("day"), rs.getInt("hour"), rs.getLong("orders"), rs.getLong("total")))
                .list();
    }

    /** One row per person: an account, or a guest's phone number (for a gift, the number of the person who paid). All sample orders share a number, so there the name counts. */
    private static final String PEOPLE = """
            WITH people AS (
                SELECT (array_agg(coalesce(u.name, o.gift_from, o.customer_name) ORDER BY o.placed_at DESC))[1] AS name,
                       bool_or(o.user_id IS NOT NULL) AS account, count(*) AS orders, sum(o.total) AS total, max(o.placed_at) AS last_at,
                       coalesce(sum(o.total) FILTER (WHERE o.placed_at >= :from), 0) AS total_now
                  FROM orders o
                  LEFT JOIN users u ON u.id = o.user_id
                 WHERE o.status <> 'CANCELLED'
                 GROUP BY CASE WHEN o.sample THEN 'sample ' || o.customer_name
                               ELSE coalesce(o.user_id::text, o.gift_phone, o.phone) END
                HAVING max(o.placed_at) >= :from)
            """;

    Loyalty loyalty(Instant from) {
        return db.sql(PEOPLE + """
                        SELECT count(*) AS customers, count(*) FILTER (WHERE orders > 1) AS returning_n, coalesce(sum(total_now), 0) AS total,
                               coalesce(sum(total_now) FILTER (WHERE orders > 1), 0) AS returning_total
                          FROM people""")
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new Loyalty(rs.getLong("customers"), rs.getLong("returning_n"), rs.getLong("total"), rs.getLong("returning_total")))
                .single();
    }

    List<Regular> regulars(Instant from) {
        return db.sql(PEOPLE + "SELECT * FROM people WHERE orders > 1 ORDER BY orders DESC, total DESC, name LIMIT 10")
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new Regular(rs.getString("name"), rs.getBoolean("account"), rs.getLong("orders"), rs.getLong("total"),
                        rs.getTimestamp("last_at").toInstant()))
                .list();
    }

    List<CouponResult> coupons(Instant from) {
        return db.sql("""
                        SELECT CASE WHEN b.coupon_code IS NULL THEN o.coupon_code END AS code, count(*) AS orders,
                               sum(o.discount) AS discount, sum(o.total) AS total
                          FROM orders o
                          LEFT JOIN birthday_treats b ON b.coupon_code = o.coupon_code
                         WHERE o.coupon_code IS NOT NULL AND o.placed_at >= :from AND o.status <> 'CANCELLED'
                         GROUP BY 1
                         ORDER BY total DESC, code""")
                .param("from", Timestamp.from(from))
                .query((rs, n) -> new CouponResult(rs.getString("code"), rs.getLong("orders"), rs.getLong("discount"), rs.getLong("total")))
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
