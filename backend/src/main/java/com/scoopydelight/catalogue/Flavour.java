package com.scoopydelight.catalogue;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "flavours")
public class Flavour {
    static final int DEFAULT_STOCK = 40;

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
    private int sortOrder;
    private Instant updatedAt;

    protected Flavour() {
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
}
