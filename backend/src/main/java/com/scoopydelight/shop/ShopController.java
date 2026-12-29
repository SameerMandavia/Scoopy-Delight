package com.scoopydelight.shop;

import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.Objects;
import java.util.stream.Stream;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ShopController {
    private final ShopSettings settings;
    private final ActivityService activity;

    ShopController(ShopSettings settings, ActivityService activity) {
        this.settings = settings;
        this.activity = activity;
    }

    @GetMapping("/api/shop")
    ShopConfig get() {
        return settings.current();
    }

    @PutMapping("/api/admin/shop")
    @Transactional
    public ShopConfig save(@Valid @RequestBody ShopConfig next, @AuthenticationPrincipal Jwt jwt) {
        var hours = next.hours();
        if (Stream.of(hours.weekday(), hours.saturday(), hours.sunday()).filter(Objects::nonNull).anyMatch(d -> !d.opens().isBefore(d.closes()))) {
            throw ApiException.badRequest("Closing time must be after opening time.");
        }
        ShopConfig old = settings.current();
        var changed = new ArrayList<String>();
        if (!old.contact().equals(next.contact())) {
            changed.add("contact details");
        }
        if (!old.prices().equals(next.prices())) {
            changed.add("prices");
        }
        if (!old.hours().equals(hours)) {
            changed.add("opening hours");
        }
        if (!changed.isEmpty()) {
            settings.save(next);
            activity.log(CurrentUser.id(jwt), "Shop: changed " + String.join(", ", changed));
        }
        return next;
    }
}
