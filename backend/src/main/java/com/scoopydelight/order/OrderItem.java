package com.scoopydelight.order;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.List;

@Entity
@Table(name = "order_items")
public class OrderItem {
    static final String CONE = "cone";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String flavourId;
    private String name;
    private int unitPrice;
    private String size;
    private String toppings;
    private String scoops;
    private String vessel;
    private int qty;

    protected OrderItem() {
    }

    OrderItem(String flavourId, String name, int unitPrice, String size, List<String> toppings, List<String> scoops, String vessel, int qty) {
        this.flavourId = flavourId;
        this.name = name;
        this.unitPrice = unitPrice;
        this.size = size;
        this.toppings = String.join(",", toppings);
        this.scoops = String.join(",", scoops);
        this.vessel = vessel;
        this.qty = qty;
    }

    private static List<String> split(String value) {
        return value.isEmpty() ? List.of() : List.of(value.split(","));
    }

    public String getFlavourId() { return flavourId; }
    public String getName() { return name; }
    public int getUnitPrice() { return unitPrice; }
    public String getSize() { return size; }
    public List<String> getToppings() { return split(toppings); }
    public List<String> getScoops() { return split(scoops); }
    public String getVessel() { return vessel; }
    public int getQty() { return qty; }
}
