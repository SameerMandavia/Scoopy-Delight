package com.scoopydelight.order;

import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.StockService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.coupon.CouponService;
import com.scoopydelight.notification.Notifications;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.points.PointsService;
import com.scoopydelight.slot.SlotService;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminOrderService {
    private static final int EXPORT_LIMIT = 5000;
    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "placedAt", "id");

    private final OrderRepository orders;
    private final StockService stock;
    private final ActivityService activity;
    private final Notifications notifications;
    private final SlotService slots;
    private final PointsService points;
    private final CouponService coupons;

    AdminOrderService(OrderRepository orders, StockService stock, ActivityService activity, Notifications notifications, SlotService slots, PointsService points, CouponService coupons) {
        this.coupons = coupons;
        this.points = points;
        this.slots = slots;
        this.notifications = notifications;
        this.orders = orders;
        this.stock = stock;
        this.activity = activity;
    }

    private static Specification<CustomerOrder> matching(String q, OrderStatus status) {
        return (order, query, cb) -> {
            var where = new ArrayList<jakarta.persistence.criteria.Predicate>();
            if (status != null) {
                where.add(cb.equal(order.get("status"), status));
            }
            if (q != null && !q.isBlank()) {
                // % and _ typed by the user are ordinary characters, not wildcards
                String like = "%" + q.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                where.add(cb.or(
                        cb.like(cb.lower(order.get("code")), like, '\\'),
                        cb.like(cb.lower(order.get("customerName")), like, '\\'),
                        cb.like(order.get("phone"), like, '\\')));
            }
            return cb.and(where.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> search(String q, OrderStatus status, Pageable page) {
        var sorted = PageRequest.of(page.getPageNumber(), page.getPageSize(), NEWEST);
        return PageResponse.of(orders.findAll(matching(q, status), sorted), OrderResponse::of);
    }

    @Transactional
    public int changeStatus(List<String> codes, OrderStatus next, UUID actor) {
        List<CustomerOrder> found = orders.lockByCodes(codes);
        if (found.size() != codes.stream().distinct().count()) {
            throw ApiException.notFound("Some of those orders do not exist.");
        }
        var changed = new ArrayList<String>();
        var done = new ArrayList<CustomerOrder>();
        var restock = new TreeMap<String, Integer>();
        var freed = new ArrayList<Instant>();
        var couponUses = new ArrayList<String>();
        for (CustomerOrder order : found) {
            if (order.getStatus() == next) {
                continue;
            }
            if (!order.getStatus().canBecome(next)) {
                throw ApiException.conflict("Order " + order.getCode() + " is " + order.getStatus().label().toLowerCase(Locale.ROOT)
                        + " and cannot be changed to " + next.label().toLowerCase(Locale.ROOT) + ".");
            }
            order.changeStatus(next);
            changed.add(order.getCode());
            done.add(order);
            notifications.add(order.getUserId(), order.getCode(), next.name().toLowerCase(Locale.ROOT));
            if (next == OrderStatus.CANCELLED && !order.isSample()) {
                if (order.getCouponCode() != null) {
                    couponUses.add(order.getCouponCode());
                }
                if (order.getSlotStart() != null) {
                    freed.add(order.getSlotStart());
                }
                for (OrderItem item : order.getItems()) {
                    var ids = item.getFlavourId() == null ? item.getScoops() : List.of(item.getFlavourId());
                    ids.forEach(id -> restock.merge(id, item.getQty(), Integer::sum));
                }
            }
        }
        // one user after another in a fixed order, so two admins cannot deadlock
        done.stream().filter(o -> o.getUserId() != null).sorted(Comparator.comparing(CustomerOrder::getUserId)).forEach(o -> {
            if (next == OrderStatus.DELIVERED) {
                points.earn(o.getUserId(), o.getId(), o.getSubtotal() - o.getDiscount() - o.getPointsUsed());
            } else if (next == OrderStatus.CANCELLED) {
                points.cancel(o.getUserId(), o.getId(), o.getPointsUsed());
            }
        });
        slots.release(freed);
        coupons.giveBack(couponUses);
        stock.putBack(restock);
        if (!changed.isEmpty()) {
            activity.log(actor, "Marked " + String.join(", ", changed) + " as " + next.label());
        }
        return changed.size();
    }

    @Transactional(readOnly = true)
    public String csv(String q, OrderStatus status, ZoneId zone) {
        var date = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").withZone(zone);
        var out = new StringBuilder("\uFEFF"); // tells Excel the file is UTF-8
        line(out, List.of("Order no.", "Date", "Customer", "Phone", "Items", "Total (INR)", "Status"));
        orders.findAll(matching(q, status), PageRequest.of(0, EXPORT_LIMIT, NEWEST)).forEach(o -> line(out, List.of(
                o.getCode(), date.format(o.getPlacedAt()), o.getCustomerName(), o.getPhone(),
                o.getItems().stream().map(i -> i.getQty() + "x " + i.getName()).collect(Collectors.joining("; ")),
                String.valueOf(o.getTotal()), o.getStatus().label())));
        return out.toString();
    }

    private static void line(StringBuilder out, List<String> cells) {
        out.append(cells.stream().map(AdminOrderService::cell).collect(Collectors.joining(","))).append("\r\n");
    }

    /** A cell starting with = + - @ would run as a formula in a spreadsheet, so it is prefixed with a quote. */
    static String cell(String value) {
        String safe = value.matches("(?s)^[=+\\-@\\t\\r].*") ? "'" + value : value;
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }

    /** Demo data for the dashboard: does not touch stock. */
    @Transactional
    public void addSamples(UUID actor) {
        String[] names = {"Aarav", "Diya", "Kabir", "Meera", "Rohan", "Isha", "Vihaan", "Anaya"};
        String[][] picks = {{"vanilla-bean", "Vanilla Bean", "99"}, {"mango-sorbet", "Mango Sorbet", "99"},
                {"chocolate-fudge", "Chocolate Fudge", "119"}, {"salted-caramel", "Salted Caramel", "129"},
                {"rose-kulfi", "Rose Kulfi", "129"}};
        for (int i = 0; i < 24; i++) {
            String[] pick = picks[i % picks.length];
            int qty = 1 + i % 3;
            int unit = Integer.parseInt(pick[2]);
            var item = new OrderItem(pick[0], pick[1], unit, "small", List.of(), List.of(), qty);
            orders.save(new CustomerOrder(OrderService.newCode(), null, UUID.randomUUID(), "sample", names[i % names.length],
                    "9876543210", "12 Sample Street, Demo Town", "560001", Pricing.totals(unit * qty, 0), null,
                    i % 11 == 5 ? OrderStatus.CANCELLED : OrderStatus.DELIVERED, true,
                    Instant.now().minus(i % 7, ChronoUnit.DAYS).minus(i, ChronoUnit.HOURS), null, List.of(item)));
        }
        activity.log(actor, "Added 24 sample orders");
    }

    @Transactional
    public void removeSamples(UUID actor) {
        orders.deleteBySampleTrue();
        activity.log(actor, "Removed sample orders");
    }
}
