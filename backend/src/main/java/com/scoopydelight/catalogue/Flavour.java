package com.scoopydelight.catalogue;

import com.scoopydelight.catalogue.FlavourDtos.FlavourForm;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Locale;

@Entity
@Table(name = "flavours")
public class Flavour {
    /** The id a cart uses for a sundae from the builder. No flavour may have it. */
    public static final String CUSTOM_SUNDAE = "custom-sundae";

    static final int DEFAULT_STOCK = 40;
    private static final String NO_PHOTO = "/images/no-photo.svg";

    @Id
    private String id;
    private String name;
    private String category;
    private String description;
    private int price;
    private int defaultPrice;
    private int stock;
    private boolean soldOut;
    private BigDecimal rating;
    private int reviews;
    private boolean bestseller;
    private String color;
    private String image;
    private boolean vegan;
    private boolean eggless;
    private boolean nutFree;
    private boolean hidden;
    private String nameHi;
    private String descriptionHi;
    private int sortOrder;
    private Instant updatedAt;

    protected Flavour() {
    }

    /** No photo yet: the picture is set right after, when there is one. */
    Flavour(String id, int price, int stock, int sortOrder) {
        this.id = id;
        this.price = price;
        this.defaultPrice = price;
        this.stock = stock;
        this.soldOut = stock == 0;
        this.sortOrder = sortOrder;
        this.rating = BigDecimal.ZERO;
        this.image = NO_PHOTO;
    }

    void describe(FlavourForm form) {
        name = form.name();
        nameHi = form.nameHi();
        category = form.category();
        description = form.description();
        descriptionHi = form.descriptionHi();
        color = form.color().toLowerCase(Locale.ROOT);
        bestseller = form.bestseller();
        vegan = form.vegan();
        eggless = form.eggless();
        nutFree = form.nutFree();
        updatedAt = Instant.now();
    }

    void changeImage(String address) {
        image = address;
        updatedAt = Instant.now();
    }

    void changeHidden(boolean value) {
        hidden = value;
        updatedAt = Instant.now();
    }

    void changePrice(int newPrice) {
        price = newPrice;
        updatedAt = Instant.now();
    }

    /** Running out sells the flavour out; restocking an empty one puts it back on sale. */
    void changeStock(int newStock) {
        if (newStock == 0) {
            soldOut = true;
        } else if (stock == 0) {
            soldOut = false;
        }
        stock = newStock;
        updatedAt = Instant.now();
    }

    void changeSoldOut(boolean value) {
        soldOut = value;
        updatedAt = Instant.now();
    }

    void reset() {
        price = defaultPrice;
        stock = DEFAULT_STOCK;
        soldOut = false;
        updatedAt = Instant.now();
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }
    public int getPrice() { return price; }
    public int getDefaultPrice() { return defaultPrice; }
    public int getStock() { return stock; }
    public boolean isSoldOut() { return soldOut; }
    public BigDecimal getRating() { return rating; }
    public int getReviews() { return reviews; }
    public boolean isBestseller() { return bestseller; }
    public String getColor() { return color; }
    public String getImage() { return image; }
    public boolean isVegan() { return vegan; }
    public boolean isEggless() { return eggless; }
    public boolean isNutFree() { return nutFree; }
    public boolean isHidden() { return hidden; }
    public String getNameHi() { return nameHi; }
    public String getDescriptionHi() { return descriptionHi; }
}
