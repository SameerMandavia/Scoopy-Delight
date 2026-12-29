package com.scoopydelight.contact;

import com.scoopydelight.auth.LoginThrottle;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The contact form, and the admin's list of what came in. */
@RestController
class ContactController {
    record NewMessage(
            @NotBlank(message = "Please enter your name.") @Size(max = 80, message = "Name must be 2 to 80 characters.") String name,
            @NotBlank(message = "Please enter your email.") @Size(max = 254, message = "Enter a valid email address.")
            @Pattern(regexp = "\\S+@\\S+\\.\\S+", message = "Enter a valid email address.") String email,
            @NotNull(message = "Please write a message.") @Size(min = 10, max = 1000, message = "Write 10 to 1000 characters.") String message) {
        NewMessage {
            name = name == null ? null : name.trim();
            email = email == null ? null : email.trim();
            message = message == null ? null : message.trim();
        }
    }

    record Message(long id, String name, String email, String message, Instant createdAt, boolean done) {
    }

    record Done(@NotNull Boolean done) {
    }

    private final JdbcClient db;
    private final LoginThrottle throttle;

    ContactController(JdbcClient db, LoginThrottle throttle) {
        this.db = db;
        this.throttle = throttle;
    }

    @PostMapping("/api/contact")
    @ResponseStatus(HttpStatus.CREATED)
    void send(@Valid @RequestBody NewMessage body, HttpServletRequest request) {
        // counted apart from logins, so a flood of messages cannot lock anybody out
        throttle.attempt(body.email().toLowerCase(Locale.ROOT), "contact|" + request.getRemoteAddr());
        db.sql("INSERT INTO contact_messages (name, email, body) VALUES (:name, :email, :body)")
                .param("name", body.name()).param("email", body.email()).param("body", body.message()).update();
    }

    /** Open messages first, then the newest. */
    @GetMapping("/api/admin/messages")
    PageResponse<Message> list(@RequestParam(required = false) String q, @RequestParam(required = false) Boolean done, Pageable requested) {
        Pageable page = PageResponse.unsorted(requested);
        var items = matching("SELECT id, name, email, body, created_at, is_done" + MATCHING + " ORDER BY is_done, created_at DESC, id DESC LIMIT :limit OFFSET :offset", q, done)
                .param("limit", page.getPageSize()).param("offset", page.getOffset())
                .query((rs, n) -> new Message(rs.getLong("id"), rs.getString("name"), rs.getString("email"), rs.getString("body"),
                        rs.getTimestamp("created_at").toInstant(), rs.getBoolean("is_done")))
                .list();
        long total = matching("SELECT count(*)" + MATCHING, q, done).query(Long.class).single();
        return new PageResponse<>(items, page.getPageNumber(), page.getPageSize(), total);
    }

    private static final String MATCHING = """
             FROM contact_messages
            WHERE (lower(name) LIKE :q OR lower(email) LIKE :q OR lower(body) LIKE :q) AND is_done = coalesce(:done, is_done)""";

    private JdbcClient.StatementSpec matching(String sql, String q, Boolean done) {
        return db.sql(sql).param("q", Filters.like(q)).param("done", done, java.sql.Types.BOOLEAN);
    }

    /** For the number on the admin's tab. */
    @GetMapping("/api/admin/messages/open")
    Map<String, Long> open() {
        return Map.of("count", db.sql("SELECT count(*) FROM contact_messages WHERE NOT is_done").query(Long.class).single());
    }

    @PatchMapping("/api/admin/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void mark(@PathVariable long id, @Valid @RequestBody Done body) {
        found(db.sql("UPDATE contact_messages SET is_done = :done WHERE id = :id").param("done", body.done()).param("id", id).update());
    }

    @DeleteMapping("/api/admin/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        found(db.sql("DELETE FROM contact_messages WHERE id = :id").param("id", id).update());
    }

    private static void found(int rows) {
        if (rows == 0) {
            throw ApiException.notFound("No such message.");
        }
    }
}
