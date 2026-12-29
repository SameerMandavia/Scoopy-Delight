package com.scoopydelight.coupon;

import com.scoopydelight.catalogue.StockService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.slot.SlotService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CouponService {
    /** title and description are only text for customers. The discount is for the categories or flavours; both empty = everything. */
    public record Coupon(String code, int percent, boolean active, int minOrder, LocalDate expiresOn, Integer usageLimit, int used, String title, String description,
            List<String> categories, List<String> flavours) {
        boolean forEverything() {
            return categories.isEmpty() && flavours.isEmpty();
        }

        /** A custom sundae counts only when all its scoops do, so the discount never covers a flavour outside the offer. */
        public boolean covers(Collection<StockService.Sellable> scoops) {
            return forEverything() || scoops.stream().allMatch(f -> categories.contains(f.category()) || flavours.contains(f.id()));
        }
    }

    /** What the admin sees beside a coupon; the first one that fits. Same as state() in AdminCoupons.jsx. */
    enum State {
        OFF, EXPIRED, USED_UP, ON
    }

    private static final String STATE = "CASE WHEN NOT active THEN 'OFF' WHEN expires_on < :today THEN 'EXPIRED' WHEN used >= usage_limit THEN 'USED_UP' ELSE 'ON' END";

    private static final String COLUMNS = "code, percent, active, min_order, expires_on, usage_limit, used, title, description, categories, flavours";
    private static final RowMapper<Coupon> ROW = (rs, n) -> new Coupon(rs.getString("code"), rs.getInt("percent"),
            rs.getBoolean("active"), rs.getInt("min_order"), rs.getObject("expires_on", LocalDate.class),
            rs.getObject("usage_limit", Integer.class), rs.getInt("used"), rs.getString("title"), rs.getString("description"),
            list(rs.getString("categories")), list(rs.getString("flavours")));

    /** Birthday coupons belong to one customer. */
    private static final String PUBLIC = "NOT EXISTS (SELECT 1 FROM birthday_treats b WHERE b.coupon_code = coupons.code)";

    private final JdbcClient db;
    private final Clock clock;

    CouponService(JdbcClient db, Clock clock) {
        this.db = db;
        this.clock = clock;
    }

    private static List<String> list(String text) {
        return text.isEmpty() ? List.of() : List.of(text.split(","));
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

    /** Percent off the items the coupon covers. The minimum order counts all items. */
    public int percentFor(Coupon coupon, int subtotal, int covered) {
        if (subtotal < coupon.minOrder()) {
            throw ApiException.badRequest("This coupon needs items worth ₹" + coupon.minOrder() + " or more.");
        }
        if (covered == 0) {
            throw ApiException.badRequest("This coupon does not work for the items in your cart.");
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

    PageResponse<Coupon> search(String q, State state, Pageable page) {
        String matching = " FROM coupons WHERE " + PUBLIC + " AND (lower(code) LIKE :q OR lower(title) LIKE :q OR lower(description) LIKE :q) AND (" + STATE + ") = coalesce(:state, " + STATE + ")";
        var params = new java.util.HashMap<String, Object>();
        params.put("q", Filters.like(q));
        params.put("today", today());
        params.put("state", new org.springframework.jdbc.core.SqlParameterValue(java.sql.Types.VARCHAR, state == null ? null : state.name()));
        params.put("limit", page.getPageSize());
        params.put("offset", page.getOffset());
        var items = db.sql("SELECT " + COLUMNS + matching + " ORDER BY active DESC, created_at DESC, code LIMIT :limit OFFSET :offset").params(params).query(ROW).list();
        long total = db.sql("SELECT count(*)" + matching).params(params).query(Long.class).single();
        return new PageResponse<>(items, page.getPageNumber(), page.getPageSize(), total);
    }

    /** Locked, so the activity log compares with what is really there. */
    Coupon forEdit(String code) {
        return db.sql("SELECT " + COLUMNS + " FROM coupons WHERE code = :code AND " + PUBLIC + " FOR UPDATE").param("code", code).query(ROW).optional()
                .orElseThrow(() -> ApiException.notFound("There is no coupon " + code + "."));
    }

    boolean create(Coupon c) {
        return db.sql("""
                        INSERT INTO coupons (code, percent, active, min_order, expires_on, usage_limit, title, description, categories, flavours)
                        VALUES (:code, :percent, :active, :min, :expires, :limit, :title, :description, :categories, :flavours) ON CONFLICT (code) DO NOTHING""")
                .param("code", c.code()).param("percent", c.percent()).param("active", c.active()).param("min", c.minOrder())
                .param("expires", c.expiresOn(), java.sql.Types.DATE).param("limit", c.usageLimit(), java.sql.Types.INTEGER)
                .param("title", c.title()).param("description", c.description())
                .param("categories", String.join(",", c.categories())).param("flavours", String.join(",", c.flavours())).update() == 1;
    }

    /** Never touches "used": only orders change that. */
    void edit(Coupon c) {
        db.sql("""
                        UPDATE coupons SET percent = :percent, active = :active, min_order = :min, expires_on = :expires, usage_limit = :limit, title = :title, description = :description,
                               categories = :categories, flavours = :flavours
                         WHERE code = :code""")
                .param("code", c.code()).param("percent", c.percent()).param("active", c.active()).param("min", c.minOrder())
                .param("expires", c.expiresOn(), java.sql.Types.DATE).param("limit", c.usageLimit(), java.sql.Types.INTEGER)
                .param("title", c.title()).param("description", c.description())
                .param("categories", String.join(",", c.categories())).param("flavours", String.join(",", c.flavours())).update();
    }
}
