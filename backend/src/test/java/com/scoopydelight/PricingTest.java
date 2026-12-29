package com.scoopydelight;

import static org.assertj.core.api.Assertions.assertThat;

import com.scoopydelight.order.Pricing;
import com.scoopydelight.shop.ShopConfig;
import java.util.List;
import org.junit.jupiter.api.Test;

class PricingTest {
    private static final ShopConfig.Prices PRICES = ShopConfig.DEFAULT.prices();

    @Test
    void sizesAndToppings() {
        assertThat(Pricing.unitPrice(PRICES, 100, "small", 0)).isEqualTo(100);
        assertThat(Pricing.unitPrice(PRICES, 100, "medium", 0)).isEqualTo(140);
        assertThat(Pricing.unitPrice(PRICES, 100, "large", 2)).isEqualTo(220);
        assertThat(Pricing.sundaeBase(List.of(99, 109))).isEqualTo(104);
    }

    @Test
    void deliveryIsFreeOnlyAbove499AfterDiscount() {
        assertThat(Pricing.totals(PRICES, 499, 0).delivery()).isEqualTo(49);
        assertThat(Pricing.totals(PRICES, 500, 0).delivery()).isZero();
        assertThat(Pricing.totals(PRICES, 555, 10)).isEqualTo(new Pricing.Totals(555, 56, 0, 49, 548));
        assertThat(Pricing.totals(PRICES, 556, 10)).isEqualTo(new Pricing.Totals(556, 56, 0, 0, 500));
    }

    @Test
    void pointsLowerTheTotalButKeepFreeDelivery() {
        assertThat(Pricing.withPoints(PRICES, 600, 60, 270)).isEqualTo(new Pricing.Totals(600, 60, 270, 0, 270));
        assertThat(Pricing.withPoints(PRICES, 100, 0, 50)).isEqualTo(new Pricing.Totals(100, 0, 50, 49, 99));
    }
}
