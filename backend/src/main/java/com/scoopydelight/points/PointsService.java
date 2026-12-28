package com.scoopydelight.points;

import com.scoopydelight.common.ApiException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Scoop points: 1 point for every 10 rupees paid for items, given when the order is delivered. 1 point = 1 rupee off. */
@Service
public class PointsService {
    public static final int RUPEES_PER_POINT = 10;

    public record Entry(String kind, int points, String orderCode, Instant at) {
    }

    public record Points(int balance, List<Entry> history) {
    }

    private final JdbcClient db;

    PointsService(JdbcClient db) {
        this.db = db;
    }

    @Transactional(readOnly = true)
    public Points of(UUID user) {
        List<Entry> history = db.sql("""
                        SELECT e.kind, e.points, o.code, e.created_at
                          FROM point_entries e JOIN orders o ON o.id = e.order_id
                         WHERE e.user_id = :user ORDER BY e.id DESC LIMIT 50""")
                .param("user", user)
                .query((rs, n) -> new Entry(rs.getString("kind"), rs.getInt("points"), rs.getString("code"),
                        rs.getTimestamp("created_at").toInstant()))
                .list();
        int balance = db.sql("SELECT points FROM users WHERE id = :user").param("user", user).query(Integer.class).optional().orElse(0);
        return new Points(balance, history);
    }

    /** How many points this order may use: at most half the price of the items. Locks the balance until the order is saved. */
    @Transactional(propagation = Propagation.MANDATORY)
    public int usable(UUID user, int itemsPrice) {
        if (user == null) {
            throw ApiException.badRequest("Please log in to use your points.");
        }
        return Math.min(lockedBalance(user), itemsPrice / 2);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void use(UUID user, long orderId, int points) {
        add(user, orderId, "USED", -points);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void earn(UUID user, long orderId, int itemsPaid) {
        add(user, orderId, "EARNED", itemsPaid / RUPEES_PER_POINT);
    }

    /** A cancelled order returns the points it used and loses the points it earned (as far as they are still there). */
    @Transactional(propagation = Propagation.MANDATORY)
    public void cancel(UUID user, long orderId, int pointsUsed) {
        add(user, orderId, "RETURNED", pointsUsed);
        int earned = db.sql("SELECT points FROM point_entries WHERE order_id = :order AND kind = 'EARNED'")
                .param("order", orderId).query(Integer.class).optional().orElse(0);
        if (earned > 0) {
            add(user, orderId, "REMOVED", -Math.min(earned, lockedBalance(user)));
        }
    }

    private int lockedBalance(UUID user) {
        return db.sql("SELECT points FROM users WHERE id = :user FOR UPDATE").param("user", user).query(Integer.class).optional().orElse(0);
    }

    /** History row and balance in one statement. If the row exists already, nothing is inserted, so nothing is added either. */
    private void add(UUID user, long orderId, String kind, int points) {
        if (points == 0) {
            return;
        }
        db.sql("""
                        WITH entry AS (
                            INSERT INTO point_entries (user_id, order_id, kind, points) VALUES (:user, :order, :kind, :points)
                            ON CONFLICT (order_id, kind) DO NOTHING
                            RETURNING points)
                        UPDATE users SET points = users.points + entry.points FROM entry WHERE users.id = :user""")
                .param("user", user).param("order", orderId).param("kind", kind).param("points", points).update();
    }
}
