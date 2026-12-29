package com.scoopydelight.coupon;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.CatalogueNames;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.coupon.CouponService.Coupon;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CouponController {
    /** What a customer may know: not how often it was used. */
    record PublicCoupon(String code, int percent, int minOrder, String title, String description, List<String> categories, List<String> flavours) {
    }

    record Rules(
            @Min(value = 1, message = "Discount must be 1 to 90 percent.") @Max(value = 90, message = "Discount must be 1 to 90 percent.") int percent,
            boolean active,
            @Min(value = 0, message = "Minimum order cannot be negative.") @Max(value = 100000, message = "That minimum order is too high.") int minOrder,
            LocalDate expiresOn,
            @Min(value = 1, message = "The usage limit must be 1 or more, or empty.") Integer usageLimit,
            @Size(max = 60, message = "The coupon title can be 60 characters at most.") String title,
            @Size(max = 200, message = "The coupon description can be 200 characters at most.") String description,
            @Size(max = 20) List<@NotNull String> categories,
            @Size(max = 40, message = "You can choose up to 40 flavours.") List<@NotNull String> flavours) {
        Rules {
            title = title == null ? "" : title.trim();
            description = description == null ? "" : description.trim();
            categories = categories == null ? List.of() : categories.stream().distinct().toList();
            flavours = flavours == null ? List.of() : flavours.stream().distinct().toList();
        }

        Coupon as(String code) {
            if (expiresOn != null && expiresOn.getYear() > 2100) {
                throw ApiException.badRequest("The last day is too far away. Leave it empty for no end.");
            }
            return new Coupon(code, percent, active, minOrder, expiresOn, usageLimit, 0, title, description, categories, flavours);
        }
    }

    record NewCoupon(
            @NotNull @Pattern(regexp = "\\s*[A-Za-z0-9]{3,20}\\s*", message = "Use 3 to 20 letters and numbers for the code.") String code,
            @NotNull @Valid Rules rules) {
    }

    private final CouponService coupons;
    private final ActivityService activity;
    private final CatalogueNames catalogue;

    CouponController(CouponService coupons, ActivityService activity, CatalogueNames catalogue) {
        this.catalogue = catalogue;
        this.coupons = coupons;
        this.activity = activity;
    }

    @GetMapping("/api/coupons/{code}")
    PublicCoupon check(@PathVariable String code, @AuthenticationPrincipal Jwt jwt) {
        Coupon c = coupons.valid(code, CurrentUser.id(jwt));
        if (c.usageLimit() != null && c.used() >= c.usageLimit()) {
            throw ApiException.conflict("That coupon has been used up.");
        }
        return new PublicCoupon(c.code(), c.percent(), c.minOrder(), c.title(), c.description(), c.categories(), c.flavours());
    }

    @GetMapping("/api/admin/coupons")
    PageResponse<Coupon> list(@RequestParam(required = false) String q, @RequestParam(required = false) CouponService.State state, Pageable page) {
        return coupons.search(q, state, PageResponse.unsorted(page));
    }

    @PostMapping("/api/admin/coupons")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Coupon create(@Valid @RequestBody NewCoupon body, @AuthenticationPrincipal Jwt jwt) {
        Coupon coupon = body.rules().as(CouponService.normal(body.code()));
        checkLimit(coupon);
        if (coupon.expiresOn() != null && coupon.expiresOn().isBefore(coupons.today())) {
            throw ApiException.badRequest("The last day is already over.");
        }
        if (!coupons.create(coupon)) {
            throw ApiException.conflict("There is already a coupon " + coupon.code() + ".");
        }
        activity.log(CurrentUser.id(jwt), ActivityKind.COUPONS, "New coupon " + coupon.code() + ", " + coupon.percent() + "% off" + (coupon.forEverything() ? "" : " " + limitedTo(coupon)));
        return coupon;
    }

    @PutMapping("/api/admin/coupons/{code}")
    @Transactional
    public Coupon edit(@PathVariable String code, @Valid @RequestBody Rules body, @AuthenticationPrincipal Jwt jwt) {
        Coupon coupon = body.as(CouponService.normal(code));
        checkLimit(coupon);
        Coupon old = coupons.forEdit(coupon.code());
        coupons.edit(coupon);
        UUID admin = CurrentUser.id(jwt);
        log(admin, coupon, "discount", old.percent() + "%", coupon.percent() + "%");
        log(admin, coupon, "minimum order", "₹" + old.minOrder(), "₹" + coupon.minOrder());
        log(admin, coupon, "works on", limitedTo(old), limitedTo(coupon));
        log(admin, coupon, "last day", day(old.expiresOn()), day(coupon.expiresOn()));
        log(admin, coupon, "total uses", limit(old.usageLimit()), limit(coupon.usageLimit()));
        log(admin, coupon, "title", text(old.title()), text(coupon.title()));
        log(admin, coupon, "description", text(old.description()), text(coupon.description()));
        log(admin, coupon, "is", old.active() ? "on" : "off", coupon.active() ? "on" : "off");
        return new Coupon(coupon.code(), coupon.percent(), coupon.active(), coupon.minOrder(), coupon.expiresOn(), coupon.usageLimit(), old.used(), coupon.title(), coupon.description(), coupon.categories(), coupon.flavours());
    }

    private void checkLimit(Coupon coupon) {
        if (!coupon.categories().isEmpty() && !coupon.flavours().isEmpty()) {
            throw ApiException.badRequest("Choose categories or flavours, not both.");
        }
        if (!catalogue.categories().containsAll(coupon.categories())) {
            throw ApiException.badRequest("There is no such category.");
        }
        if (!catalogue.allFlavours(coupon.flavours())) {
            throw ApiException.badRequest("There is no such flavour.");
        }
    }

    /** Shortened, so that both sides fit in one line of the log. */
    private String limitedTo(Coupon coupon) {
        if (coupon.forEverything()) {
            return "all items";
        }
        String names = String.join(", ", coupon.categories().isEmpty() ? catalogue.of(coupon.flavours()) : coupon.categories());
        return names.length() > 200 ? names.substring(0, 199) + "…" : names;
    }

    private void log(UUID admin, Coupon coupon, String what, String old, String next) {
        if (!Objects.equals(old, next)) {
            activity.log(admin, ActivityKind.COUPONS, coupon.code() + " " + what + " " + old + " → " + next);
        }
    }

    private static String day(LocalDate day) {
        return day == null ? "no end" : day.format(DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH));
    }

    private static String limit(Integer uses) {
        return uses == null ? "no limit" : uses.toString();
    }

    private static String text(String text) {
        return text.isEmpty() ? "empty" : "“" + text + "”";
    }
}
