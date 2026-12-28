package com.scoopydelight.coupon;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.slot.SlotService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CouponService {
    public record Coupon(String code, int percent, boolean active, int minOrder, LocalDate expiresOn, Integer usageLimit, int used) {
    }

    private static final String COLUMNS = "code, percent, active, min_order, expires_on, usage_limit, used";
    private static final RowMapper<Coupon> ROW = (rs, n) -> new Coupon(rs.getString("code"), rs.getInt("percent"),
            rs.getBoolean("active"), rs.getInt("min_order"), rs.getObject("expires_on", LocalDate.class),
            rs.getObject("usage_limit", Integer.class), rs.getInt("used"));

    /** Birthday coupons belong to one customer. */
    private static final String PUBLIC = "NOT EXISTS (SELECT 1 FROM birthday_treats b WHERE b.coupon_code = coupons.code)";

    private final JdbcClient db;
    private final Clock clock;

    CouponService(JdbcClient db, Clock clock) {
        this.db = db;
        this.clock = clock;
    }

    LocalDate today() {
        return LocalDate.now(clock.withZone(SlotService.SHOP_ZONE));
    }

    public static String normal(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    /** The coupon if it is switched on, not expired and not somebody else's birthday coupon (user is null for guests). The usage limit is checked for real in {@link #use}. */
    public Coupon valid(String code, UUID user) {
        Coupon coupon = db.sql("SELECT " + COLUMNS + " FROM coupons WHERE code = :code AND active AND (" + PUBLIC
                        + " OR EXISTS (SELECT 1 FROM birthday_treats b WHERE b.coupon_code = coupons.code AND b.user_id = :user))")
                .param("code", normal(code)).param("user", user, java.sql.Types.OTHER).query(ROW).optional()
                .orElseThrow(() -> ApiException.badRequest("That coupon code is not valid."));
        if (coupon.expiresOn() != null && coupon.expiresOn().isBefore(today())) {
            throw ApiException.badRequest("That coupon has expired.");
        }
        return coupon;
    }

    /** Percent off for a cart with this items total. */
    public int percentFor(Coupon coupon, int subtotal) {
        if (subtotal < coupon.minOrder()) {
            throw ApiException.badRequest("This coupon needs items worth ₹" + coupon.minOrder() + " or more.");
        }
        return coupon.percent();
    }

    /** Counts one use, or fails the whole order. One statement, so the last use cannot be taken twice. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void use(String code) {
        int changed = db.sql("UPDATE coupons SET used = used + 1 WHERE code = :code AND active AND (usage_limit IS NULL OR used < usage_limit)")
                .param("code", code).update();
        if (changed == 0) {
            throw ApiException.conflict("That coupon has been used up.");
        }
    }

    /** Cancelled orders give their use back. In code order, so two admins cannot deadlock. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void giveBack(Collection<String> codes) {
        var counts = new TreeMap<String, Integer>();
        codes.forEach(c -> counts.merge(c, 1, Integer::sum));
        counts.forEach((code, n) -> db.sql("UPDATE coupons SET used = greatest(0, used - :n) WHERE code = :code")
                .param("n", n).param("code", code).update());
    }

    List<Coupon> all() {
        return db.sql("SELECT " + COLUMNS + " FROM coupons WHERE " + PUBLIC + " ORDER BY active DESC, created_at DESC, code").query(ROW).list();
    }

    boolean create(Coupon c) {
        return db.sql("""
                        INSERT INTO coupons (code, percent, active, min_order, expires_on, usage_limit)
                        VALUES (:code, :percent, :active, :min, :expires, :limit) ON CONFLICT (code) DO NOTHING""")
                .param("code", c.code()).param("percent", c.percent()).param("active", c.active()).param("min", c.minOrder())
                .param("expires", c.expiresOn(), java.sql.Types.DATE).param("limit", c.usageLimit(), java.sql.Types.INTEGER).update() == 1;
    }

    /** Never touches "used": only orders change that. */
    boolean edit(Coupon c) {
        return db.sql("""
                        UPDATE coupons SET percent = :percent, active = :active, min_order = :min, expires_on = :expires, usage_limit = :limit
                         WHERE code = :code AND\s""" + PUBLIC)
                .param("code", c.code()).param("percent", c.percent()).param("active", c.active()).param("min", c.minOrder())
                .param("expires", c.expiresOn(), java.sql.Types.DATE).param("limit", c.usageLimit(), java.sql.Types.INTEGER).update() == 1;
    }
}
