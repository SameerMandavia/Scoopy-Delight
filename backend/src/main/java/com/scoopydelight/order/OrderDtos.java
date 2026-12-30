package com.scoopydelight.order;

import com.scoopydelight.catalogue.Flavour;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class OrderDtos {
    private OrderDtos() {
    }

    public record ItemRequest(
            @NotBlank @Size(max = 40) String flavourId,
            @NotBlank @Size(max = 10) String size,
            @Size(max = 6) List<@NotBlank @Size(max = 20) String> toppings,
            @Size(max = 3) List<@NotBlank @Size(max = 40) String> scoops,
            @Pattern(regexp = "cone|cup", message = "Choose a cone or a cup.") String vessel, // null = cone
            @Min(1) @Max(10) int qty) {
    }

    /** The person who sends and pays for a gift. The shop calls this number, not the one of the surprised friend. */
    public record Gift(
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String from,
            @NotNull @Pattern(regexp = "[6-9]\\d{9}", message = "Enter a valid 10-digit Indian mobile number (starts with 6-9).") String phone,
            @Size(max = 200, message = "The gift message can be 200 characters at most.") String message) {
    }

    /** Note: no prices. The server works them out; expectedTotal only lets it warn about a change. */
    public record PlaceOrderRequest(
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String customerName,
            @NotNull @Pattern(regexp = "[6-9]\\d{9}", message = "Enter a valid 10-digit Indian mobile number (starts with 6-9).") String phone,
            @NotBlank(message = "Please enter your delivery address.") @Size(min = 10, max = 300, message = "Address must be 10 to 300 characters.") String address,
            @NotNull @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a valid 6-digit PIN code.") String pin,
            @Size(max = 20) String coupon,
            Integer expectedTotal,
            Instant slotStart, // null = deliver now
            boolean usePoints, // yes or no: the server decides how many
            @Valid Gift gift, // null = not a gift
            @NotEmpty(message = "Your cart is empty.") @Size(max = 30) List<@Valid @NotNull ItemRequest> items) {
    }

    public record ItemResponse(String id, String name, int qty, String size, int unit, List<String> toppings, List<String> scoops, String vessel) {
        static ItemResponse of(OrderItem i) {
            return new ItemResponse(i.getFlavourId() == null ? Flavour.CUSTOM_SUNDAE : i.getFlavourId(), i.getName(),
                    i.getQty(), i.getSize(), i.getUnitPrice(), i.getToppings(), i.getScoops(), i.getVessel());
        }
    }

    public record OrderResponse(String code, OrderStatus status, Instant placedAt, String customerName, String phone,
            String address, String pin, int subtotal, int discount, int pointsUsed, int delivery, int total, String coupon,
            boolean sample, UUID userId, Instant slotStart, Gift gift, List<ItemResponse> items, boolean cancelledByCustomer) {
        static OrderResponse of(CustomerOrder o) {
            return new OrderResponse(o.getCode(), o.getStatus(), o.getPlacedAt(), o.getCustomerName(), o.getPhone(),
                    o.getAddress(), o.getPin(), o.getSubtotal(), o.getDiscount(), o.getPointsUsed(), o.getDelivery(), o.getTotal(),
                    o.getCouponCode(), o.isSample(), o.getUserId(), o.getSlotStart(), o.getGift(), o.getItems().stream().map(ItemResponse::of).toList(),
                    o.isCancelledByCustomer());
        }

        private static String firstName(String name) {
            return name.split("\\s+")[0];
        }

        /** For someone who only knows the order number: no phone, no address, no gift message, first names only. */
        static OrderResponse limited(CustomerOrder o) {
            return new OrderResponse(o.getCode(), o.getStatus(), o.getPlacedAt(), firstName(o.getCustomerName()), null,
                    null, o.getPin(), o.getSubtotal(), o.getDiscount(), o.getPointsUsed(), o.getDelivery(), o.getTotal(),
                    o.getCouponCode(), o.isSample(), null, o.getSlotStart(),
                    o.getGift() == null ? null : new Gift(firstName(o.getGift().from()), null, null), o.getItems().stream().map(ItemResponse::of).toList(),
                    o.isCancelledByCustomer());
        }
    }

    /** The Idempotency-Key the order was made with: only the browser that ordered knows it. Signed-in customers do not need it. */
    public record CancelRequest(UUID key) {
    }

    public record StatusUpdate(@NotEmpty @Size(max = 100) List<@NotBlank String> codes, @NotNull OrderStatus status) {
    }
}
