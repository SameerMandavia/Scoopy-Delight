package com.scoopydelight.order;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.scoopydelight.catalogue.StockService;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.coupon.CouponService;
import com.scoopydelight.notification.Notifications;
import com.scoopydelight.order.OrderDtos.ItemRequest;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.order.OrderDtos.PlaceOrderRequest;
import com.scoopydelight.points.PointsService;
import com.scoopydelight.shop.ShopSettings;
import com.scoopydelight.slot.SlotService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class OrderService {
    public record Placed(OrderResponse order, boolean created) {
    }

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O, 1/I

    private final OrderRepository orders;
    private final CouponService coupons;
    private final StockService stock;
    private final Notifications notifications;
    private final SlotService slots;
    private final PointsService points;
    private final ShopSettings shop;
    private final ObjectMapper json;
    private final TransactionTemplate tx;

    OrderService(OrderRepository orders, CouponService coupons, StockService stock, ObjectMapper json,
            PlatformTransactionManager txManager, Notifications notifications, SlotService slots, PointsService points, ShopSettings shop) {
        this.shop = shop;
        this.points = points;
        this.slots = slots;
        this.notifications = notifications;
        this.orders = orders;
        this.coupons = coupons;
        this.stock = stock;
        this.json = json;
        this.tx = new TransactionTemplate(txManager);
    }

    static String newCode() {
        var code = new StringBuilder("SD");
        for (int i = 0; i < 8; i++) {
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    /**
     * Not @Transactional on purpose: when the same checkout arrives twice at once, the second transaction
     * fails on the unique key and we must read the first order in a fresh one.
     */
    public Placed place(PlaceOrderRequest request, UUID idempotencyKey, UUID userId) {
        String hash = hash(request);
        Optional<Placed> earlier = findEarlier(idempotencyKey, hash, userId);
        if (earlier.isPresent()) {
            return earlier.get();
        }
        try {
            return tx.execute(s -> new Placed(create(request, idempotencyKey, hash, userId), true));
        } catch (DataIntegrityViolationException | ApiException e) {
            // a twin request may have won: its order used the points or the last scoop, which is why this one failed
            return findEarlier(idempotencyKey, hash, userId).orElseThrow(() -> e);
        }
    }

    private Optional<Placed> findEarlier(UUID key, String hash, UUID userId) {
        return tx.execute(s -> orders.findByIdempotencyKey(key).map(o -> {
            if (!o.getRequestHash().equals(hash) || !Objects.equals(o.getUserId(), userId)) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "This Idempotency-Key was already used for another order.");
            }
            return new Placed(OrderResponse.of(o), false);
        }));
    }

    /** One transaction: the order, its items and the stock change all happen, or none of them. */
    private OrderResponse create(PlaceOrderRequest request, UUID key, String hash, UUID userId) {
        if (request.slotStart() == null) {
            slots.requireOpen();
        }
        var prices = shop.current().prices();
        var wanted = new LinkedHashSet<String>();
        for (ItemRequest item : request.items()) {
            if (Pricing.CUSTOM_SUNDAE.equals(item.flavourId())) {
                wanted.addAll(orEmpty(item.scoops()));
            } else {
                wanted.add(item.flavourId());
            }
        }
        Map<String, StockService.Sellable> menu = stock.prices(wanted);

        var items = new ArrayList<OrderItem>();
        var units = new TreeMap<String, Integer>();
        int subtotal = 0;
        for (ItemRequest item : request.items()) {
            Integer needed = Pricing.SIZES.get(item.size());
            if (needed == null) {
                throw ApiException.badRequest("Unknown size: " + item.size());
            }
            List<String> toppings = orEmpty(item.toppings()).stream().distinct().sorted().toList();
            if (!Pricing.TOPPINGS.containsAll(toppings)) {
                throw ApiException.badRequest("Unknown topping.");
            }
            boolean sundae = Pricing.CUSTOM_SUNDAE.equals(item.flavourId());
            List<String> scoops = sundae ? orEmpty(item.scoops()) : List.of();
            if (sundae && scoops.size() != needed) {
                throw ApiException.badRequest("A " + item.size() + " sundae needs " + needed + " scoop(s).");
            }
            String vessel = sundae && item.vessel() != null ? item.vessel() : OrderItem.CONE; // only the builder offers a cup
            List<String> used = sundae ? scoops : List.of(item.flavourId());
            if (!menu.keySet().containsAll(used)) {
                throw ApiException.badRequest("Unknown flavour in your cart.");
            }
            used.forEach(id -> units.merge(id, item.qty(), Integer::sum));
            int base = sundae ? Pricing.sundaeBase(scoops.stream().map(id -> menu.get(id).price()).toList())
                    : menu.get(item.flavourId()).price();
            int unit = Pricing.unitPrice(prices, base, item.size(), toppings.size());
            subtotal += unit * item.qty();
            items.add(new OrderItem(sundae ? null : item.flavourId(), sundae ? "Custom Sundae" : menu.get(item.flavourId()).name(),
                    unit, item.size(), toppings, scoops, vessel, item.qty()));
        }

        String couponCode = null;
        int percent = 0;
        if (request.coupon() != null && !request.coupon().isBlank()) {
            var coupon = coupons.valid(request.coupon(), userId);
            couponCode = coupon.code();
            percent = coupons.percentFor(coupon, subtotal);
        }
        int discount = Pricing.discount(subtotal, percent);
        int pointsUsed = request.usePoints() ? points.usable(userId, subtotal - discount) : 0;
        Pricing.Totals totals = Pricing.withPoints(prices, subtotal, discount, pointsUsed);
        if (request.expectedTotal() != null && request.expectedTotal() != totals.total()) {
            throw ApiException.conflict("Prices changed: your total is now ₹" + totals.total() + ". Please check and order again.");
        }

        // save first: a duplicate request stops here on the unique key, before it can touch stock
        CustomerOrder order = orders.saveAndFlush(new CustomerOrder(newCode(), userId, key, hash,
                request.customerName().trim(), request.phone(), request.address().trim(), request.pin(), totals,
                couponCode, OrderStatus.PLACED, false, Instant.now(), request.slotStart(), request.gift(), items));
        // always in this order (points, slot, coupon, stock), here and when cancelling, so transactions cannot deadlock
        points.use(userId, order.getId(), pointsUsed);
        if (request.slotStart() != null) {
            slots.book(request.slotStart());
        }
        if (couponCode != null) {
            coupons.use(couponCode);
        }
        stock.take(units, id -> menu.get(id).name());
        notifications.add(userId, order.getCode(), "placed");
        return OrderResponse.of(order);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> mine(UUID userId, Pageable page) {
        return PageResponse.of(orders.findByUserIdOrderByPlacedAtDesc(userId, PageResponse.unsorted(page)), OrderResponse::of);
    }

    @Transactional(readOnly = true)
    public OrderResponse track(String code, UUID userId, boolean admin) {
        CustomerOrder order = orders.findByCode(code.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> ApiException.notFound("We could not find that order."));
        boolean owner = userId != null && userId.equals(order.getUserId());
        return owner || admin ? OrderResponse.of(order) : OrderResponse.limited(order);
    }

    private static List<String> orEmpty(List<String> list) {
        return list == null ? List.of() : list;
    }

    private String hash(PlaceOrderRequest request) {
        try {
            byte[] bytes = json.writeValueAsString(request).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (JsonProcessingException | NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
