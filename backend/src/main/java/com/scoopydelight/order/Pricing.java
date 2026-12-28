package com.scoopydelight.order;

import java.util.List;
import java.util.Map;
import java.util.Set;

/** The shop's price rules. Same as frontend/src/data/config.js, but only these decide what is charged. */
public final class Pricing {
    public static final String CUSTOM_SUNDAE = "custom-sundae";
    public static final int TOPPING_PRICE = 20;
    public static final int DELIVERY_FEE = 49;
    public static final int FREE_DELIVERY_ABOVE = 499;
    public static final Set<String> TOPPINGS = Set.of("sprinkles", "choco-chips", "nuts", "caramel", "cream", "cherry");

    public record Size(int extra, int scoops) {
    }

    public static final Map<String, Size> SIZES = Map.of(
            "small", new Size(0, 1), "medium", new Size(40, 2), "large", new Size(80, 3));

    public record Totals(int subtotal, int discount, int pointsUsed, int delivery, int total) {
    }

    private Pricing() {
    }

    public static int unitPrice(int basePrice, Size size, int toppings) {
        return basePrice + size.extra() + toppings * TOPPING_PRICE;
    }

    /** A sundae's base is the rounded average of its scoops' prices. */
    public static int sundaeBase(List<Integer> scoopPrices) {
        return (int) Math.round(scoopPrices.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    public static Totals totals(int subtotal, int couponPercent) {
        return withPoints(subtotal, discount(subtotal, couponPercent), 0);
    }

    public static int discount(int subtotal, int couponPercent) {
        return (int) Math.round(subtotal * couponPercent / 100.0);
    }

    /** Points do not change the delivery fee: using them never costs you your free delivery. */
    public static Totals withPoints(int subtotal, int discount, int points) {
        int afterDiscount = subtotal - discount;
        int delivery = subtotal == 0 || afterDiscount > FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
        return new Totals(subtotal, discount, points, delivery, afterDiscount - points + delivery);
    }
}
