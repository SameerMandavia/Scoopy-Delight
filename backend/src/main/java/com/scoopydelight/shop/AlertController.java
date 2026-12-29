package com.scoopydelight.shop;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.mail.Mailer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/order-alert")
class AlertController {
    record Change(@Size(max = 254) @Pattern(regexp = "|[^\\s,;]+@[^\\s,;]+\\.[^\\s,;]+", message = "Enter one valid email address.") String email) {
        Change {
            email = email == null ? "" : email.trim();
        }
    }

    /** canSend is false until the server has an email account, so the admin does not wait for mails that never come. */
    record Alert(String email, boolean canSend) {
    }

    private final AlertSettings settings;
    private final Mailer mailer;
    private final ActivityService activity;

    AlertController(AlertSettings settings, Mailer mailer, ActivityService activity) {
        this.settings = settings;
        this.mailer = mailer;
        this.activity = activity;
    }

    @GetMapping
    Alert get() {
        return new Alert(settings.email(), mailer.ready());
    }

    @PutMapping
    @Transactional
    public Alert save(@Valid @RequestBody Change body, @AuthenticationPrincipal Jwt jwt) {
        String old = settings.email();
        if (!old.equals(body.email())) {
            settings.save(body.email());
            activity.log(CurrentUser.id(jwt), ActivityKind.SHOP, "New order email " + shown(old) + " → " + shown(body.email()));
        }
        return new Alert(body.email(), mailer.ready());
    }

    private static String shown(String email) {
        return email.isEmpty() ? "off" : email;
    }
}
