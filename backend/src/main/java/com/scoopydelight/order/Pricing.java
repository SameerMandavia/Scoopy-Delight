package com.scoopydelight.order;

import com.scoopydelight.shop.ShopConfig.Prices;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** The shop's price rules, with the amounts from Admin > Shop details. Same as frontend/src/utils/pricing.js, but only these decide what is charged. */
public final class Pricing {
    public static final String CUSTOM_SUNDAE = "custom-sundae";
    public static final Set<String> TOPPINGS = Set.of("sprinkles", "choco-chips", "nuts", "caramel", "cream", "cherry");

    /** Size to number of scoops. */
    public static final Map<String, Integer> SIZES = Map.of("small", 1, "medium", 2, "large", 3);

    public record Totals(int subtotal, int discount, int pointsUsed, int delivery, int total) {
    }

    private Pricing() {
    }

    public static int unitPrice(Prices prices, int basePrice, String size, int toppings) {
        int extra = switch (size) {
            case "medium" -> prices.medium();
            case "large" -> prices.large();
            default -> 0;
        };
        return basePrice + extra + toppings * prices.topping();
    }

    /** A sundae's base is the rounded average of its scoops' prices. */
    public static int sundaeBase(List<Integer> scoopPrices) {
        return (int) Math.round(scoopPrices.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    public static Totals totals(Prices prices, int subtotal, int couponPercent) {
        return withPoints(prices, subtotal, discount(subtotal, couponPercent), 0);
    }

    public static int discount(int subtotal, int couponPercent) {
        return (int) Math.round(subtotal * couponPercent / 100.0);
    }

    /** Points do not change the delivery fee: using them never costs you your free delivery. */
    public static Totals withPoints(Prices prices, int subtotal, int discount, int points) {
        int afterDiscount = subtotal - discount;
        int delivery = subtotal == 0 || afterDiscount > prices.freeDeliveryAbove() ? 0 : prices.deliveryFee();
        return new Totals(subtotal, discount, points, delivery, afterDiscount - points + delivery);
    }
}
