package com.scoopydelight.notification;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Order updates for signed-in customers. Writes join the caller's transaction. */
@Component
public class Notifications {
    public record Item(long id, String orderId, String status, Instant at, boolean read) {
    }

    private final JdbcTemplate jdbc;

    Notifications(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Guests (no user id) get nothing here; their browser watches the order number instead. */
    public void add(UUID userId, String orderCode, String status) {
        if (userId != null) {
            jdbc.update("INSERT INTO notifications (user_id, order_code, status) VALUES (?, ?, ?)", userId, orderCode, status);
        }
    }

    List<Item> latest(UUID userId) {
        return jdbc.query("""
                SELECT id, order_code, status, created_at, is_read FROM notifications
                 WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30""",
                (rs, n) -> new Item(rs.getLong("id"), rs.getString("order_code"), rs.getString("status"),
                        rs.getTimestamp("created_at").toInstant(), rs.getBoolean("is_read")),
                userId);
    }

    void markAllRead(UUID userId) {
        jdbc.update("UPDATE notifications SET is_read = true WHERE user_id = ? AND NOT is_read", userId);
    }

    void clear(UUID userId) {
        jdbc.update("DELETE FROM notifications WHERE user_id = ?", userId);
    }
}
