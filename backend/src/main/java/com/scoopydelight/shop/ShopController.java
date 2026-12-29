package com.scoopydelight.shop;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.List;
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
    /** What everybody can read. closed: null = the shop follows its hours. */
    record Shop(ShopConfig.Contact contact, ShopConfig.Prices prices, ShopConfig.Hours hours, ShopConfig.Delivery delivery, Closing.Closed closed) {
    }

    private final Closing closing;
    private final ShopSettings settings;
    private final ActivityService activity;

    ShopController(ShopSettings settings, Closing closing, ActivityService activity) {
        this.closing = closing;
        this.settings = settings;
        this.activity = activity;
    }

    @GetMapping("/api/shop")
    Shop get() {
        var now = settings.current();
        return new Shop(now.contact(), now.prices(), now.hours(), now.delivery(), closing.current().orElse(null));
    }

    @PutMapping("/api/admin/shop")
    @Transactional
    public ShopConfig save(@Valid @RequestBody ShopConfig next, @AuthenticationPrincipal Jwt jwt) {
        var hours = next.hours();
        if (Stream.of(hours.weekday(), hours.saturday(), hours.sunday()).filter(Objects::nonNull).anyMatch(d -> !d.opens().isBefore(d.closes()))) {
            throw ApiException.badRequest("Closing time must be after opening time.");
        }
        ShopConfig old = settings.current();
        if (!old.equals(next)) {
            settings.save(next);
            changes(old, next).forEach(line -> activity.log(CurrentUser.id(jwt), ActivityKind.SHOP, line));
        }
        return next;
    }

    /** One line for each thing that changed, like "Delivery fee ₹49 → ₹59". */
    private static List<String> changes(ShopConfig old, ShopConfig next) {
        var lines = new ArrayList<String>();
        var a = old.contact();
        var b = next.contact();
        add(lines, "Address", text(a.address()), text(b.address()));
        add(lines, "Phone", text(a.phone()), text(b.phone()));
        add(lines, "Email", text(a.email()), text(b.email()));
        add(lines, "Instagram link", text(a.instagram()), text(b.instagram()));
        add(lines, "Facebook link", text(a.facebook()), text(b.facebook()));
        add(lines, "X link", text(a.x()), text(b.x()));
        var p = old.prices();
        var n = next.prices();
        add(lines, "Delivery fee", "₹" + p.deliveryFee(), "₹" + n.deliveryFee());
        add(lines, "Free delivery above", "₹" + p.freeDeliveryAbove(), "₹" + n.freeDeliveryAbove());
        add(lines, "Medium size extra", "₹" + p.medium(), "₹" + n.medium());
        add(lines, "Large size extra", "₹" + p.large(), "₹" + n.large());
        add(lines, "Topping price", "₹" + p.topping(), "₹" + n.topping());
        add(lines, "Monday to Friday", text(old.hours().weekday()), text(next.hours().weekday()));
        add(lines, "Saturday", text(old.hours().saturday()), text(next.hours().saturday()));
        add(lines, "Sunday", text(old.hours().sunday()), text(next.hours().sunday()));
        var was = old.delivery().pins();
        var now = next.delivery().pins();
        pins(lines, "added", now.stream().filter(pin -> !was.contains(pin)).toList());
        pins(lines, "removed", was.stream().filter(pin -> !now.contains(pin)).toList());
        if (was.isEmpty() != now.isEmpty()) {
            add(lines, "Delivery area", area(was), area(now));
        }
        return lines;
    }

    private static void add(List<String> lines, String what, String old, String next) {
        if (!old.equals(next)) {
            lines.add(what + " " + old + " → " + next);
        }
    }

    private static void pins(List<String> lines, String what, List<String> pins) {
        if (!pins.isEmpty()) {
            lines.add("Delivery PIN codes " + what + ": " + text(String.join(", ", pins)));
        }
    }

    private static String area(List<String> pins) {
        return pins.isEmpty() ? "everywhere" : "only the PIN codes";
    }

    /** Shortened, so that both sides fit in one line of the log. */
    private static String text(String value) {
        return value.isEmpty() ? "empty" : value.length() > 200 ? value.substring(0, 199) + "…" : value;
    }

    private static String text(ShopConfig.Day day) {
        return day == null ? "closed" : day.open() + "–" + day.close();
    }
}
