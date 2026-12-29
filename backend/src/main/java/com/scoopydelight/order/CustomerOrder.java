package com.scoopydelight.order;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.BatchSize;

@Entity
@Table(name = "orders")
public class CustomerOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String code;
    private UUID userId;
    private UUID idempotencyKey;
    private String requestHash;
    private String customerName;
    private String phone;
    private String address;
    private String pin;
    private int subtotal;
    private int discount;
    private int pointsUsed;
    private int delivery;
    private int total;
    private String couponCode;
    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    private boolean cancelledByCustomer;
    private boolean sample;
    private Instant placedAt;
    private Instant slotStart;
    private String giftFrom;
    private String giftPhone;
    private String giftMessage;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "order_id", nullable = false, updatable = false)
    @OrderBy("id")
    @BatchSize(size = 100) // a page of orders loads its items in one query, not one per order
    private List<OrderItem> items = new ArrayList<>();

    protected CustomerOrder() {
    }

    CustomerOrder(String code, UUID userId, UUID idempotencyKey, String requestHash, String customerName, String phone,
            String address, String pin, Pricing.Totals totals, String couponCode, OrderStatus status, boolean sample,
            Instant placedAt, Instant slotStart, OrderDtos.Gift gift, List<OrderItem> items) {
        this.code = code;
        this.userId = userId;
        this.idempotencyKey = idempotencyKey;
        this.requestHash = requestHash;
        this.customerName = customerName;
        this.phone = phone;
        this.address = address;
        this.pin = pin;
        this.subtotal = totals.subtotal();
        this.discount = totals.discount();
        this.pointsUsed = totals.pointsUsed();
        this.delivery = totals.delivery();
        this.total = totals.total();
        this.couponCode = couponCode;
        this.status = status;
        this.sample = sample;
        this.placedAt = placedAt;
        this.slotStart = slotStart;
        if (gift != null) {
            this.giftFrom = gift.from().trim();
            this.giftPhone = gift.phone();
            this.giftMessage = gift.message() == null || gift.message().isBlank() ? null : gift.message().trim();
        }
        this.items.addAll(items);
    }

    void changeStatus(OrderStatus next) { status = next; }

    void cancelByCustomer() {
        status = OrderStatus.CANCELLED;
        cancelledByCustomer = true;
    }

    Long getId() { return id; }
    public String getCode() { return code; }
    public UUID getUserId() { return userId; }
    UUID getIdempotencyKey() { return idempotencyKey; }
    public String getRequestHash() { return requestHash; }
    public String getCustomerName() { return customerName; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
    public String getPin() { return pin; }
    public int getSubtotal() { return subtotal; }
    public int getDiscount() { return discount; }
    public int getPointsUsed() { return pointsUsed; }
    public int getDelivery() { return delivery; }
    public int getTotal() { return total; }
    public String getCouponCode() { return couponCode; }
    public OrderStatus getStatus() { return status; }
    public boolean isCancelledByCustomer() { return cancelledByCustomer; }
    public boolean isSample() { return sample; }
    public Instant getPlacedAt() { return placedAt; }
    public Instant getSlotStart() { return slotStart; }
    public OrderDtos.Gift getGift() { return giftFrom == null ? null : new OrderDtos.Gift(giftFrom, giftPhone, giftMessage); }
    public List<OrderItem> getItems() { return items; }
}
