package com.scoopydelight.shop;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

/** What the admin sets in Admin > Shop details. The browser gets the same values, but only the server's decide what is charged. */
public record ShopConfig(@NotNull @Valid Contact contact, @NotNull @Valid Prices prices, @NotNull @Valid Hours hours, @Valid Delivery delivery) {
    private static final String LINK = "|https://\\S+";
    private static final String LINK_HELP = "Enter the full link, starting with https://";
    private static final String AMOUNT_HELP = "That amount is not possible.";
    private static final String TIME = "([01]\\d|2[0-3]):[0-5]\\d";
    private static final String TIME_HELP = "Enter a time like 11:00.";

    /** Settings saved before there was a delivery area have none: the shop delivers everywhere. */
    public ShopConfig {
        delivery = delivery == null ? new Delivery(List.of()) : delivery;
    }

    /** The PIN codes the shop delivers to. Empty = everywhere. */
    public record Delivery(
            @Size(max = 500, message = "You can enter up to 500 PIN codes.") List<@NotNull @Pattern(regexp = "[1-9]\\d{5}", message = "Every PIN code needs 6 digits.") String> pins) {
        public Delivery {
            pins = pins == null ? List.of() : pins.stream().distinct().toList();
        }

        public boolean covers(String pin) {
            return pins.isEmpty() || pins.contains(pin);
        }
    }

    /** Empty means: not shown. */
    public record Contact(
            @Size(max = 300, message = "Address must be 300 characters or fewer.") String address,
            @Pattern(regexp = "|\\+?[0-9][0-9 ()-]{6,18}[0-9]", message = "Enter a phone number with 8 to 20 digits.") String phone,
            @Size(max = 254) @Pattern(regexp = "|\\S+@\\S+\\.\\S+", message = "Enter a valid email address.") String email,
            @Size(max = 200) @Pattern(regexp = LINK, message = LINK_HELP) String instagram,
            @Size(max = 200) @Pattern(regexp = LINK, message = LINK_HELP) String facebook,
            @Size(max = 200) @Pattern(regexp = LINK, message = LINK_HELP) String x) {
        public Contact {
            address = clean(address);
            phone = clean(phone);
            email = clean(email);
            instagram = clean(instagram);
            facebook = clean(facebook);
            x = clean(x);
        }

        private static String clean(String text) {
            return text == null ? "" : text.trim();
        }
    }

    /** Whole rupees. medium and large are added to a flavour's price (small adds nothing), topping is for each one. */
    public record Prices(
            @NotNull(message = AMOUNT_HELP) @Min(value = 0, message = AMOUNT_HELP) @Max(value = 9999, message = AMOUNT_HELP) Integer deliveryFee,
            @NotNull(message = AMOUNT_HELP) @Min(value = 1, message = AMOUNT_HELP) @Max(value = 99999, message = AMOUNT_HELP) Integer freeDeliveryAbove,
            @NotNull(message = AMOUNT_HELP) @Min(value = 0, message = AMOUNT_HELP) @Max(value = 9999, message = AMOUNT_HELP) Integer medium,
            @NotNull(message = AMOUNT_HELP) @Min(value = 0, message = AMOUNT_HELP) @Max(value = 9999, message = AMOUNT_HELP) Integer large,
            @NotNull(message = AMOUNT_HELP) @Min(value = 0, message = AMOUNT_HELP) @Max(value = 9999, message = AMOUNT_HELP) Integer topping) {
    }

    /** "11:00" to "22:00", on the same day. */
    public record Day(@NotNull(message = TIME_HELP) @Pattern(regexp = TIME, message = TIME_HELP) String open,
            @NotNull(message = TIME_HELP) @Pattern(regexp = TIME, message = TIME_HELP) String close) {
        public LocalTime opens() {
            return LocalTime.parse(open);
        }

        public LocalTime closes() {
            return LocalTime.parse(close);
        }
    }

    /** null = closed that day. */
    public record Hours(@Valid Day weekday, @Valid Day saturday, @Valid Day sunday) {
        public Day on(DayOfWeek day) {
            return switch (day) {
                case SATURDAY -> saturday;
                case SUNDAY -> sunday;
                default -> weekday;
            };
        }
    }

    /** Until the admin saves something. Same as the start values in frontend/src/shared/data/config.js. */
    public static final ShopConfig DEFAULT = new ShopConfig(
            new Contact("", "", "", "", "", ""),
            new Prices(49, 499, 40, 80, 20),
            new Hours(new Day("11:00", "22:00"), new Day("10:00", "23:30"), new Day("10:00", "23:00")),
            new Delivery(List.of()));
}
