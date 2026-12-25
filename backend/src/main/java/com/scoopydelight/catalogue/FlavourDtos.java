package com.scoopydelight.catalogue;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;

public final class FlavourDtos {
    private FlavourDtos() {
    }

    public record FlavourResponse(String id, String name, String category, String description, int price,
            int defaultPrice, int stock, boolean soldOut, BigDecimal rating, int reviews, boolean bestseller,
            String color, String image, boolean vegan, boolean eggless, boolean nutFree) {
        static FlavourResponse of(Flavour f) {
            return new FlavourResponse(f.getId(), f.getName(), f.getCategory(), f.getDescription(), f.getPrice(),
                    f.getDefaultPrice(), f.getStock(), f.isSoldOut(), f.getRating(), f.getReviews(), f.isBestseller(),
                    f.getColor(), f.getImage(), f.isVegan(), f.isEggless(), f.isNutFree());
        }

        FlavourResponse withRating(BigDecimal newRating, int newCount) {
            return new FlavourResponse(id, name, category, description, price, defaultPrice, stock, soldOut, newRating,
                    newCount, bestseller, color, image, vegan, eggless, nutFree);
        }
    }

    /** Only the fields that are sent change. */
    public record FlavourUpdate(
            @Min(value = 1, message = "Price must be at least 1.") @Max(value = 9999, message = "Price is too high.") Integer price,
            @Min(value = 0, message = "Stock cannot be negative.") @Max(value = 9999, message = "Stock is too high.") Integer stock,
            Boolean soldOut) {
    }
}
