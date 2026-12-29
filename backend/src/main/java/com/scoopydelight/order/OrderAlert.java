package com.scoopydelight.order;

import com.scoopydelight.catalogue.CatalogueNames;
import com.scoopydelight.config.AppProperties;
import com.scoopydelight.mail.Mailer;
import com.scoopydelight.order.OrderDtos.ItemResponse;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.shop.AlertSettings;
import com.scoopydelight.slot.SlotService;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Emails the shop about a new order, and when the customer cancels one. Call it after the order is saved for good.
 * It works in the background and never throws: a mail problem must not cost an order.
 */
@Component
class OrderAlert {
    private static final Logger log = LoggerFactory.getLogger(OrderAlert.class);
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", Locale.ENGLISH).withZone(SlotService.SHOP_ZONE);

    private final AlertSettings settings;
    private final Mailer mailer;
    private final AppProperties props;
    private final CatalogueNames names;

    OrderAlert(AlertSettings settings, Mailer mailer, AppProperties props, CatalogueNames names) {
        this.settings = settings;
        this.mailer = mailer;
        this.props = props;
        this.names = names;
    }

    void placed(OrderResponse order) {
        send(order, "New order " + order.code() + ", ₹" + order.total(), "A new order is waiting.");
    }

    void cancelled(OrderResponse order) {
        send(order, "Cancelled: order " + order.code(), "The customer cancelled this order. Please do not make it.");
    }

    private void send(OrderResponse order, String subject, String intro) {
        Thread.startVirtualThread(() -> {
            try {
                String to = settings.email();
                if (!to.isEmpty() && mailer.ready()) {
                    mailer.send(to, subject, text(order, intro));
                }
            } catch (RuntimeException e) {
                log.error("The email about order {} was not sent", order.code(), e);
            }
        });
    }

    /** No phone number and no address: mailboxes keep things for years, and the order page has both. */
    private String text(OrderResponse o, String intro) {
        String items = o.items().stream().map(this::line).collect(Collectors.joining("\n"));
        return intro + "\n\n"
                + "Order " + o.code() + "\n"
                + "Deliver: " + (o.slotStart() == null ? "now" : when(o.slotStart())) + "\n"
                + "PIN code: " + o.pin() + "\n\n"
                + items + "\n\n"
                + "Total: ₹" + o.total() + "\n"
                + (o.gift() == null ? "Payment: on delivery" : "Payment: this is a gift. Call the sender, do not ask for money at the door.") + "\n\n"
                + "Address and phone number: " + props.siteUrl() + "/admin?tab=orders&q=" + o.code() + "\n";
    }

    private String line(ItemResponse item) {
        String scoops = item.scoops().isEmpty() ? "" : " with " + String.join(" + ", names.of(item.scoops()));
        String toppings = item.toppings().isEmpty() ? "" : ", toppings: " + String.join(", ", item.toppings());
        return item.qty() + " x " + item.name() + " (" + item.size() + ")" + ("cup".equals(item.vessel()) ? " in a cup" : "") + scoops + toppings;
    }

    private static String when(Instant start) {
        return WHEN.format(start);
    }
}
