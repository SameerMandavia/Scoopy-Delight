package com.scoopydelight.order;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "coupons")
public class Coupon {
    @Id
    private String code;
    private int percent;
    private boolean active;

    protected Coupon() {
    }

    int getPercent() { return percent; }
    boolean isActive() { return active; }
}
