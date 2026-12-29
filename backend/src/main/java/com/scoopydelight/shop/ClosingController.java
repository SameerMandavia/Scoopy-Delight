package com.scoopydelight.shop;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.shop.Closing.Closed;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/shop/closed")
class ClosingController {
    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm", Locale.ENGLISH).withZone(SHOP_ZONE);

    /** until: a time on the shop's clock, like "2026-12-31T11:00"; null = until the admin opens the shop again. */
    record Change(@Size(max = 120, message = "The closed message can be 120 characters at most.") String message, LocalDateTime until) {
        Change {
            message = message == null ? "" : message.strip();
        }
    }

    private final Closing closing;
    private final ActivityService activity;
    private final Clock clock;

    ClosingController(Closing closing, ActivityService activity, Clock clock) {
        this.closing = closing;
        this.activity = activity;
        this.clock = clock;
    }

    @PutMapping
    @Transactional
    public Closed close(@Valid @RequestBody Change body, @AuthenticationPrincipal Jwt jwt) {
        Instant now = clock.instant();
        Instant until = body.until() == null ? null : body.until().atZone(SHOP_ZONE).toInstant();
        if (until != null && (!until.isAfter(now) || until.isAfter(now.plus(Duration.ofDays(366))))) {
            throw ApiException.badRequest("Choose an opening time in the next 12 months.");
        }
        var next = new Closed(body.message(), until);
        String old = closing.current().map(ClosingController::text).orElse("open");
        if (!old.equals(text(next))) {
            closing.close(next);
            activity.log(CurrentUser.id(jwt), ActivityKind.SHOP, "Shop " + old + " → " + text(next));
        }
        return next;
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void open(@AuthenticationPrincipal Jwt jwt) {
        closing.current().ifPresent(old -> activity.log(CurrentUser.id(jwt), ActivityKind.SHOP, "Shop " + text(old) + " → open"));
        closing.open();
    }

    private static String text(Closed closed) {
        return "closed " + (closed.until() == null ? "until you open it" : "until " + WHEN.format(closed.until()))
                + (closed.message().isEmpty() ? "" : " (“" + closed.message() + "”)");
    }
}
