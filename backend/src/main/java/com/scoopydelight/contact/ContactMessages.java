package com.scoopydelight.contact;

import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import java.time.Instant;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** The messages from the contact form in the database. */
@Repository
class ContactMessages {
    record Message(long id, String name, String email, String message, Instant createdAt, boolean done) {
    }

    private static final String MATCHING = """
             FROM contact_messages
            WHERE (lower(name) LIKE :q OR lower(email) LIKE :q OR lower(body) LIKE :q) AND is_done = coalesce(:done, is_done)""";

    private final JdbcClient db;

    ContactMessages(JdbcClient db) {
        this.db = db;
    }

    void add(String name, String email, String text) {
        db.sql("INSERT INTO contact_messages (name, email, body) VALUES (:name, :email, :body)")
                .param("name", name).param("email", email).param("body", text).update();
    }

    /** Open messages first, then the newest. */
    PageResponse<Message> search(String q, Boolean done, Pageable page) {
        var items = matching("SELECT id, name, email, body, created_at, is_done" + MATCHING + " ORDER BY is_done, created_at DESC, id DESC LIMIT :limit OFFSET :offset", q, done)
                .param("limit", page.getPageSize()).param("offset", page.getOffset())
                .query((rs, n) -> new Message(rs.getLong("id"), rs.getString("name"), rs.getString("email"), rs.getString("body"),
                        rs.getTimestamp("created_at").toInstant(), rs.getBoolean("is_done")))
                .list();
        long total = matching("SELECT count(*)" + MATCHING, q, done).query(Long.class).single();
        return new PageResponse<>(items, page.getPageNumber(), page.getPageSize(), total);
    }

    private JdbcClient.StatementSpec matching(String sql, String q, Boolean done) {
        return db.sql(sql).param("q", Filters.like(q)).param("done", done, java.sql.Types.BOOLEAN);
    }

    long countOpen() {
        return db.sql("SELECT count(*) FROM contact_messages WHERE NOT is_done").query(Long.class).single();
    }

    /** False when there is no such message; the same for delete. */
    boolean mark(long id, boolean done) {
        return db.sql("UPDATE contact_messages SET is_done = :done WHERE id = :id").param("done", done).param("id", id).update() > 0;
    }

    boolean delete(long id) {
        return db.sql("DELETE FROM contact_messages WHERE id = :id").param("id", id).update() > 0;
    }
}
