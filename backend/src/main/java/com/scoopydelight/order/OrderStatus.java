package com.scoopydelight.order;

public enum OrderStatus {
    PLACED("Order placed"), PREPARING("Scooping"), READY("Ready"), OUT("On the way"), DELIVERED("Delivered"), CANCELLED("Cancelled");

    private final String label;

    OrderStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /** Cancelled is final (its stock went back), and a delivered order cannot be cancelled. */
    boolean canBecome(OrderStatus next) {
        return this != CANCELLED && !(this == DELIVERED && next == CANCELLED);
    }
}
