package com.scoopydelight.order;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.order.OrderDtos.CancelRequest;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.order.OrderDtos.PlaceOrderRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
class OrderController {
    private final OrderService service;

    OrderController(OrderService service) {
        this.service = service;
    }

    /** 201 for a new order, 200 when this Idempotency-Key already made one. */
    @PostMapping
    ResponseEntity<OrderResponse> place(@Valid @RequestBody PlaceOrderRequest body,
            @RequestHeader("Idempotency-Key") UUID key, @AuthenticationPrincipal Jwt jwt) {
        if (CurrentUser.isStaff(jwt)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Staff accounts can’t place orders.");
        }
        var placed = service.place(body, key, CurrentUser.id(jwt));
        return ResponseEntity.status(placed.created() ? HttpStatus.CREATED : HttpStatus.OK).body(placed.order());
    }

    /** For the person who ordered, until the shop starts on it. */
    @PostMapping("/{code}/cancel")
    OrderResponse cancel(@PathVariable String code, @RequestBody CancelRequest body, @AuthenticationPrincipal Jwt jwt) {
        return service.cancel(code, body.key(), CurrentUser.id(jwt));
    }

    @GetMapping("/mine")
    PageResponse<OrderResponse> mine(@AuthenticationPrincipal Jwt jwt, Pageable page) {
        return service.mine(CurrentUser.id(jwt), page);
    }

    @GetMapping("/{code}")
    OrderResponse track(@PathVariable String code, @AuthenticationPrincipal Jwt jwt) {
        return service.track(code, CurrentUser.id(jwt), CurrentUser.isAdmin(jwt));
    }
}
