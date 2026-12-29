package com.scoopydelight.order;

import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.common.Zones;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.order.OrderDtos.StatusUpdate;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
class AdminOrderController {
    private final AdminOrderService service;

    AdminOrderController(AdminOrderService service) {
        this.service = service;
    }

    @GetMapping("/orders")
    PageResponse<OrderResponse> list(@RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "Asia/Kolkata") String zone, Pageable page) {
        return service.search(q, status, Filters.Days.of(from, to, zone), page);
    }

    /** Orders to make now, for the screen in the kitchen. */
    @GetMapping("/kitchen")
    List<OrderResponse> kitchen() {
        return service.kitchen();
    }

    @PatchMapping("/orders/status")
    Map<String, Integer> status(@Valid @RequestBody StatusUpdate body, @AuthenticationPrincipal Jwt jwt) {
        return Map.of("changed", service.changeStatus(body.codes(), body.status(), CurrentUser.id(jwt)));
    }

    @GetMapping("/orders/export")
    ResponseEntity<byte[]> export(@RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "Asia/Kolkata") String zone) {
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"scoopy-orders.csv\"")
                .body(service.csv(q, status, Filters.Days.of(from, to, zone), Zones.named(zone)).getBytes(StandardCharsets.UTF_8));
    }

    @PostMapping("/sample-orders")
    @ResponseStatus(HttpStatus.CREATED)
    void addSamples(@AuthenticationPrincipal Jwt jwt) {
        service.addSamples(CurrentUser.id(jwt));
    }

    @DeleteMapping("/sample-orders")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void removeSamples(@AuthenticationPrincipal Jwt jwt) {
        service.removeSamples(CurrentUser.id(jwt));
    }
}
