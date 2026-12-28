package com.scoopydelight.coupon;

import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.coupon.CouponService.Coupon;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class CouponController {
    /** What a customer may know: not how often it was used. */
    record PublicCoupon(String code, int percent, int minOrder) {
    }

    record Rules(
            @Min(value = 1, message = "Discount must be 1 to 90 percent.") @Max(value = 90, message = "Discount must be 1 to 90 percent.") int percent,
            boolean active,
            @Min(value = 0, message = "Minimum order cannot be negative.") @Max(value = 100000, message = "That minimum order is too high.") int minOrder,
            LocalDate expiresOn,
            @Min(value = 1, message = "The usage limit must be 1 or more, or empty.") Integer usageLimit) {
        Coupon as(String code) {
            if (expiresOn != null && expiresOn.getYear() > 2100) {
                throw ApiException.badRequest("The last day is too far away. Leave it empty for no end.");
            }
            return new Coupon(code, percent, active, minOrder, expiresOn, usageLimit, 0);
        }
    }

    record NewCoupon(
            @NotNull @Pattern(regexp = "\\s*[A-Za-z0-9]{3,20}\\s*", message = "Use 3 to 20 letters and numbers for the code.") String code,
            @NotNull @Valid Rules rules) {
    }

    private final CouponService coupons;
    private final ActivityService activity;

    CouponController(CouponService coupons, ActivityService activity) {
        this.coupons = coupons;
        this.activity = activity;
    }

    @GetMapping("/api/coupons/{code}")
    PublicCoupon check(@PathVariable String code, @AuthenticationPrincipal Jwt jwt) {
        Coupon c = coupons.valid(code, CurrentUser.id(jwt));
        if (c.usageLimit() != null && c.used() >= c.usageLimit()) {
            throw ApiException.conflict("That coupon has been used up.");
        }
        return new PublicCoupon(c.code(), c.percent(), c.minOrder());
    }

    @GetMapping("/api/admin/coupons")
    List<Coupon> all() {
        return coupons.all();
    }

    @PostMapping("/api/admin/coupons")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public List<Coupon> create(@Valid @RequestBody NewCoupon body, @AuthenticationPrincipal Jwt jwt) {
        Coupon coupon = body.rules().as(CouponService.normal(body.code()));
        if (coupon.expiresOn() != null && coupon.expiresOn().isBefore(coupons.today())) {
            throw ApiException.badRequest("The last day is already over.");
        }
        if (!coupons.create(coupon)) {
            throw ApiException.conflict("There is already a coupon " + coupon.code() + ".");
        }
        activity.log(CurrentUser.id(jwt), "Created coupon " + coupon.code() + " (" + coupon.percent() + "% off)");
        return coupons.all();
    }

    @PutMapping("/api/admin/coupons/{code}")
    @Transactional
    public List<Coupon> edit(@PathVariable String code, @Valid @RequestBody Rules body, @AuthenticationPrincipal Jwt jwt) {
        Coupon coupon = body.as(CouponService.normal(code));
        if (!coupons.edit(coupon)) {
            throw ApiException.notFound("There is no coupon " + coupon.code() + ".");
        }
        activity.log(CurrentUser.id(jwt), "Changed coupon " + coupon.code() + " (" + coupon.percent() + "% off, " + (coupon.active() ? "on" : "off") + ")");
        return coupons.all();
    }
}
