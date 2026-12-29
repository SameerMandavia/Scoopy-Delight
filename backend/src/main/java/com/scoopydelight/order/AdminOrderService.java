package com.scoopydelight.order;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.StockService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.config.AppProperties;
import com.scoopydelight.coupon.CouponService;
import com.scoopydelight.notification.Notifications;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.points.PointsService;
import com.scoopydelight.shop.ShopConfig.Prices;
import com.scoopydelight.shop.ShopSettings;
import com.scoopydelight.slot.SlotService;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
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
    private static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Kolkata");
    private static final Sort NEWEST = Sort.by(Sort.Direction.DESC, "placedAt", "id");

    private final OrderRepository orders;
    private final StockService stock;
    private final ActivityService activity;
    private final Notifications notifications;
    private final SlotService slots;
    private final PointsService points;
    private final CouponService coupons;
    private final AppProperties props;
    private final ShopSettings shop;

    AdminOrderService(OrderRepository orders, StockService stock, ActivityService activity, Notifications notifications, SlotService slots, PointsService points, CouponService coupons, AppProperties props, ShopSettings shop) {
        this.shop = shop;
        this.props = props;
        this.coupons = coupons;
        this.points = points;
        this.slots = slots;
        this.notifications = notifications;
        this.orders = orders;
        this.stock = stock;
        this.activity = activity;
    }

    private static Specification<CustomerOrder> matching(String q, OrderStatus status, Filters.Days days) {
        return (order, query, cb) -> {
            var where = new ArrayList<jakarta.persistence.criteria.Predicate>();
            where.add(cb.greaterThanOrEqualTo(order.get("placedAt"), days.since()));
            where.add(cb.lessThan(order.get("placedAt"), days.until()));
            if (status != null) {
                where.add(cb.equal(order.get("status"), status));
            }
            if (q != null && !q.isBlank()) {
                String like = Filters.like(q);
                where.add(cb.or(
                        cb.like(cb.lower(order.get("code")), like, '\\'),
                        cb.like(cb.lower(order.get("customerName")), like, '\\'),
                        cb.like(order.get("phone"), like, '\\')));
            }
            return cb.and(where.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> search(String q, OrderStatus status, Filters.Days days, Pageable page) {
        var sorted = PageResponse.sorted(page, NEWEST);
        return PageResponse.of(orders.findAll(matching(q, status, days), sorted), OrderResponse::of);
    }

    /** Open orders due in the last day or later. Older ones were forgotten, not waiting: they stay in the admin list. */
    @Transactional(readOnly = true)
    public List<OrderResponse> kitchen() {
        return orders.findByDueTime(List.of(OrderStatus.PLACED, OrderStatus.PREPARING, OrderStatus.READY), Instant.now().minus(Duration.ofDays(1))).stream().map(OrderResponse::of).toList();
    }

    @Transactional
    public int changeStatus(List<String> codes, OrderStatus next, UUID actor) {
        List<CustomerOrder> found = orders.lockByCodes(codes);
        if (found.size() != codes.stream().distinct().count()) {
            throw ApiException.notFound("Some of those orders do not exist.");
        }
        var changed = new TreeMap<OrderStatus, List<String>>(); // by the status they had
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
            changed.computeIfAbsent(order.getStatus(), s -> new ArrayList<>()).add(order.getCode());
            order.changeStatus(next);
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
        changed.forEach((old, names) -> activity.log(actor, ActivityKind.ORDERS, orderLine(names, old.label() + " → " + next.label())));
        return done.size();
    }

    /** Up to 100 orders can change at once, but a line holds 500 characters: the change itself must not be cut off. */
    static String orderLine(List<String> codes, String change) {
        int most = 20;
        String more = codes.size() > most ? " and " + (codes.size() - most) + " more" : "";
        return String.join(", ", codes.subList(0, Math.min(most, codes.size()))) + more + ": " + change;
    }

    @Transactional(readOnly = true)
    public String csv(String q, OrderStatus status, Filters.Days days, ZoneId zone) {
        var date = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm").withZone(zone);
        var out = new StringBuilder("\uFEFF"); // tells Excel the file is UTF-8
        line(out, List.of("Order no.", "Date", "Customer", "Phone", "Items", "Total (INR)", "Status"));
        orders.findAll(matching(q, status, days), PageRequest.of(0, EXPORT_LIMIT, NEWEST)).forEach(o -> line(out, List.of(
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

    /** One line of a sample order. One flavour is a plain item, several are a custom sundae. */
    private record Pick(int qty, String size, String vessel, List<String> flavours, List<String> toppings) {
    }

    private static final OrderDtos.Gift SAMPLE_GIFT = new OrderDtos.Gift("Nisha", "9876543211", "Happy birthday! Eat it before it melts.");
    private static final String[] SAMPLE_NAMES = {"Aarav", "Diya", "Kabir", "Meera", "Rohan", "Isha", "Vihaan", "Anaya", "Zoya", "Arjun"};
    private static final List<List<Pick>> SAMPLE_BASKETS = List.of(
            List.of(new Pick(1, "large", "cup", List.of("vanilla-bean", "rose-kulfi", "mint-chip"), List.of("cherry", "cream")),
                    new Pick(2, "small", "cone", List.of("mango-sorbet"), List.of())),
            List.of(new Pick(2, "medium", "cone", List.of("chocolate-fudge", "salted-caramel"), List.of("nuts"))),
            List.of(new Pick(1, "large", "cone", List.of("kesar-pista-kulfi"), List.of("nuts")),
                    new Pick(1, "medium", "cone", List.of("rose-kulfi"), List.of())),
            List.of(new Pick(3, "small", "cone", List.of("mango-sorbet"), List.of("sprinkles"))),
            List.of(new Pick(1, "medium", "cup", List.of("blueberry-bliss", "strawberry-swirl"), List.of("cream", "sprinkles")),
                    new Pick(1, "small", "cone", List.of("cookies-and-cream"), List.of("choco-chips"))),
            List.of(new Pick(2, "small", "cone", List.of("chocolate-fudge"), List.of("caramel"))),
            List.of(new Pick(1, "large", "cone", List.of("mango-sorbet", "strawberry-swirl", "pistachio-dream"), List.of("cherry"))));

    /** Demo data: four open orders, the rest over the last six days. Does not touch stock, slots, coupons or points. Never in the real shop, where they would spoil the kitchen list and the revenue. */
    @Transactional
    public void addSamples(UUID actor) {
        if (!props.onLocalhost()) {
            throw ApiException.conflict("Sample orders are only for trying the shop on your own computer.");
        }
        var menu = stock.prices(SAMPLE_BASKETS.stream().flatMap(List::stream).flatMap(p -> p.flavours().stream()).distinct().toList());
        var prices = shop.current().prices();
        ZonedDateTime now = ZonedDateTime.now(SHOP_ZONE);
        OrderStatus[] live = {OrderStatus.PLACED, OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.OUT};
        for (int i = 0; i < 24; i++) {
            boolean today = i < live.length;
            Instant placedAt = today ? now.minusMinutes(4 + 11L * i).toInstant()
                    : now.toLocalDate().minusDays(1 + i % 6).atTime(12 + i * 5 % 10, i * 7 % 60).atZone(SHOP_ZONE).toInstant();
            OrderStatus status = today ? live[i] : i % 11 == 5 ? OrderStatus.CANCELLED : OrderStatus.DELIVERED;
            List<OrderItem> items = SAMPLE_BASKETS.get(i % SAMPLE_BASKETS.size()).stream().map(p -> sampleItem(p, menu, prices)).toList();
            int subtotal = items.stream().mapToInt(item -> item.getUnitPrice() * item.getQty()).sum();
            orders.save(new CustomerOrder(OrderService.newCode(), null, UUID.randomUUID(), "sample", SAMPLE_NAMES[i % SAMPLE_NAMES.length],
                    "9876543210", "12 Sample Street, Demo Town", "560001", Pricing.totals(prices, subtotal, 0), null,
                    status, true, placedAt, null, i == 1 ? SAMPLE_GIFT : null, items));
        }
        activity.log(actor, ActivityKind.ORDERS, "Added 24 sample orders");
    }

    private static OrderItem sampleItem(Pick p, Map<String, StockService.Sellable> menu, Prices prices) {
        boolean sundae = p.flavours().size() > 1;
        var first = menu.get(p.flavours().getFirst());
        int base = sundae ? Pricing.sundaeBase(p.flavours().stream().map(id -> menu.get(id).price()).toList()) : first.price();
        return new OrderItem(sundae ? null : first.id(), sundae ? "Custom Sundae" : first.name(),
                Pricing.unitPrice(prices, base, p.size(), p.toppings().size()), p.size(), p.toppings(),
                sundae ? p.flavours() : List.of(), p.vessel(), p.qty());
    }

    @Transactional
    public void removeSamples(UUID actor) {
        orders.deleteBySampleTrue();
        activity.log(actor, ActivityKind.ORDERS, "Removed sample orders");
    }
}
