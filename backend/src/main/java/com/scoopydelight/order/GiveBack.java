package com.scoopydelight.order;

import com.scoopydelight.catalogue.StockService;
import com.scoopydelight.coupon.CouponService;
import com.scoopydelight.points.PointsService;
import com.scoopydelight.slot.SlotService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.TreeMap;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** What a cancelled order had taken goes back: points, slot, coupon and stock, whoever cancelled it. */
@Component
class GiveBack {
    private final PointsService points;
    private final SlotService slots;
    private final CouponService coupons;
    private final StockService stock;

    GiveBack(PointsService points, SlotService slots, CouponService coupons, StockService stock) {
        this.points = points;
        this.slots = slots;
        this.coupons = coupons;
        this.stock = stock;
    }

    /** The same order of steps as when buying, and users one after another in a fixed order, so transactions cannot deadlock. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void all(Collection<CustomerOrder> cancelled) {
        cancelled.stream().filter(o -> o.getUserId() != null).sorted(Comparator.comparing(CustomerOrder::getUserId))
                .forEach(o -> points.cancel(o.getUserId(), o.getId(), o.getPointsUsed()));
        var freed = new ArrayList<Instant>();
        var couponUses = new ArrayList<String>();
        var restock = new TreeMap<String, Integer>();
        for (CustomerOrder order : cancelled) {
            if (order.isSample()) { // demo data never took anything
                continue;
            }
            if (order.getSlotStart() != null) {
                freed.add(order.getSlotStart());
            }
            if (order.getCouponCode() != null) {
                couponUses.add(order.getCouponCode());
            }
            for (OrderItem item : order.getItems()) {
                var ids = item.getFlavourId() == null ? item.getScoops() : List.of(item.getFlavourId());
                ids.forEach(id -> restock.merge(id, item.getQty(), Integer::sum));
            }
        }
        slots.release(freed);
        coupons.giveBack(couponUses);
        stock.putBack(restock);
    }
}
