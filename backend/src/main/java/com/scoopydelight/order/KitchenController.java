package com.scoopydelight.order;

import com.scoopydelight.auth.Role;
import com.scoopydelight.auth.UserRepository;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The screen in the kitchen: the only part of the admin area a kitchen login can reach. */
@RestController
@RequestMapping("/api/admin/kitchen")
class KitchenController {
    /** What is needed to make an order and to write the gift card. Who ordered, where it goes and what it cost stay with the admin. */
    record Ticket(String code, OrderStatus status, Instant placedAt, Instant slotStart, boolean sample, Card gift, List<Item> items) {
        static Ticket of(CustomerOrder o) {
            return new Ticket(o.getCode(), o.getStatus(), o.getPlacedAt(), o.getSlotStart(), o.isSample(),
                    o.getGift() == null ? null : new Card(o.getGift().from(), o.getGift().message()),
                    o.getItems().stream().map(i -> new Item(i.getName(), i.getQty(), i.getSize(), i.getToppings(), i.getScoops(), i.getVessel())).toList());
        }
    }

    record Card(String from, String message) {
    }

    record Item(String name, int qty, String size, List<String> toppings, List<String> scoops, String vessel) {
    }

    record Move(@NotNull OrderStatus status) {
    }

    private final AdminOrderService service;
    private final UserRepository users;

    KitchenController(AdminOrderService service, UserRepository users) {
        this.service = service;
        this.users = users;
    }

    @GetMapping
    List<Ticket> open(@AuthenticationPrincipal Jwt jwt) {
        staff(jwt);
        return service.kitchen();
    }

    @PatchMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void move(@PathVariable String code, @Valid @RequestBody Move body, @AuthenticationPrincipal Jwt jwt) {
        service.moveInKitchen(code, body.status(), staff(jwt));
    }

    /** A token works for 15 minutes. Somebody whose login was removed must be out at once, so ask the database. */
    private UUID staff(Jwt jwt) {
        UUID id = CurrentUser.id(jwt);
        return users.findById(id).filter(u -> u.getRole() != Role.CUSTOMER).map(u -> id)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Your session has ended. Please log in again."));
    }
}
