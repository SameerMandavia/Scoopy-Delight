package com.scoopydelight.catalogue;

import com.scoopydelight.common.ApiException;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public final class FlavourDtos {
    private static final String ANSWER = "Answer yes or no: people with allergies rely on it.";

    private FlavourDtos() {
    }

    /** hidden: not on the menu any more, but old orders and favourites still need its name. */
    public record FlavourResponse(String id, String name, String category, String description, int price,
            int defaultPrice, int stock, boolean soldOut, BigDecimal rating, int reviews, boolean bestseller,
            String color, String image, boolean vegan, boolean eggless, boolean nutFree, boolean hidden,
            String nameHi, String descriptionHi) {
        static FlavourResponse of(Flavour f) {
            return new FlavourResponse(f.getId(), f.getName(), f.getCategory(), f.getDescription(), f.getPrice(),
                    f.getDefaultPrice(), f.getStock(), f.isSoldOut(), f.getRating(), f.getReviews(), f.isBestseller(),
                    f.getColor(), f.getImage(), f.isVegan(), f.isEggless(), f.isNutFree(), f.isHidden(),
                    f.getNameHi(), f.getDescriptionHi());
        }

        FlavourResponse withRating(BigDecimal newRating, int newCount) {
            return new FlavourResponse(id, name, category, description, price, defaultPrice, stock, soldOut, newRating,
                    newCount, bestseller, color, image, vegan, eggless, nutFree, hidden, nameHi, descriptionHi);
        }
    }

    /** Only the fields that are sent change. */
    public record FlavourUpdate(
            @Min(value = 1, message = "Price must be at least 1.") @Max(value = 9999, message = "Price is too high.") Integer price,
            @Min(value = 0, message = "Stock cannot be negative.") @Max(value = 9999, message = "Stock is too high.") Integer stock,
            Boolean soldOut, Boolean hidden) {
    }

    /**
     * A new flavour, or everything about an old one except price and stock: those change all day long, and a form that
     * was open for a while would put back an old number. photo is a JPEG in base64; null keeps the picture there is.
     */
    public record FlavourForm(
            @NotNull(message = "Flavour name must be 2 to 60 characters.") @Size(min = 2, max = 60, message = "Flavour name must be 2 to 60 characters.") String name,
            @Size(max = 60, message = "Flavour name must be 2 to 60 characters.") String nameHi,
            @NotNull(message = "Choose a category for the flavour.") @Pattern(regexp = "Classic|Fruity|Chocolate|Nutty|Kulfi", message = "Choose a category for the flavour.") String category,
            @NotNull(message = "Flavour description must be 10 to 300 characters.") @Size(min = 10, max = 300, message = "Flavour description must be 10 to 300 characters.") String description,
            @Size(max = 300, message = "Flavour description must be 10 to 300 characters.") String descriptionHi,
            @NotNull(message = "Choose a colour for the flavour.") @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "Choose a colour for the flavour.") String color,
            boolean bestseller,
            @NotNull(message = ANSWER) Boolean vegan,
            @NotNull(message = ANSWER) Boolean eggless,
            @NotNull(message = ANSWER) Boolean nutFree,
            byte[] photo,
            @Min(value = 1, message = "Price must be at least 1.") @Max(value = 9999, message = "Price is too high.") Integer price,
            @Min(value = 0, message = "Stock cannot be negative.") @Max(value = 9999, message = "Stock is too high.") Integer stock) {
        public FlavourForm {
            name = clean(name);
            nameHi = nameHi == null ? "" : clean(nameHi);
            description = clean(description);
            descriptionHi = descriptionHi == null ? "" : clean(descriptionHi);
        }

        private static String clean(String text) {
            return text == null ? null : text.strip().replaceAll("\\s+", " ");
        }

        void check() {
            if (vegan && !eggless) {
                throw ApiException.badRequest("A vegan flavour has no egg in it. Check your allergy answers.");
            }
        }
    }
}
