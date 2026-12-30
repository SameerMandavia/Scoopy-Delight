package com.scoopydelight.contact;

import com.scoopydelight.auth.LoginThrottle;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.contact.ContactMessages.Message;
import com.scoopydelight.common.PageResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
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

    record Done(@NotNull Boolean done) {
    }

    private final ContactMessages messages;
    private final LoginThrottle throttle;

    ContactController(ContactMessages messages, LoginThrottle throttle) {
        this.messages = messages;
        this.throttle = throttle;
    }

    @PostMapping("/api/contact")
    @ResponseStatus(HttpStatus.CREATED)
    void send(@Valid @RequestBody NewMessage body, HttpServletRequest request) {
        // counted apart from logins, so a flood of messages cannot lock anybody out
        throttle.attempt(body.email().toLowerCase(Locale.ROOT), "contact|" + request.getRemoteAddr());
        messages.add(body.name(), body.email(), body.message());
    }

    /** Open messages first, then the newest. */
    @GetMapping("/api/admin/messages")
    PageResponse<Message> list(@RequestParam(required = false) String q, @RequestParam(required = false) Boolean done, Pageable requested) {
        return messages.search(q, done, PageResponse.unsorted(requested));
    }

    /** For the number on the admin's tab. */
    @GetMapping("/api/admin/messages/open")
    Map<String, Long> open() {
        return Map.of("count", messages.countOpen());
    }

    @PatchMapping("/api/admin/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void mark(@PathVariable long id, @Valid @RequestBody Done body) {
        found(messages.mark(id, body.done()));
    }

    @DeleteMapping("/api/admin/messages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable long id) {
        found(messages.delete(id));
    }

    private static void found(boolean there) {
        if (!there) {
            throw ApiException.notFound("No such message.");
        }
    }
}
