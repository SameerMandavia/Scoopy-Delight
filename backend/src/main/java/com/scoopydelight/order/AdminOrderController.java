package com.scoopydelight.order;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.order.OrderDtos.OrderResponse;
import com.scoopydelight.order.OrderDtos.StatusUpdate;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Map;
import org.springframework.data.domain.Pageable;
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
            @RequestParam(required = false) OrderStatus status, Pageable page) {
        return service.search(q, status, page);
    }

    @PatchMapping("/orders/status")
    Map<String, Integer> status(@Valid @RequestBody StatusUpdate body, @AuthenticationPrincipal Jwt jwt) {
        return Map.of("changed", service.changeStatus(body.codes(), body.status(), CurrentUser.id(jwt)));
    }

    @GetMapping("/orders/export")
    ResponseEntity<byte[]> export(@RequestParam(required = false) String q,
            @RequestParam(required = false) OrderStatus status, @RequestParam(defaultValue = "Asia/Kolkata") String zone) {
        ZoneId zoneId;
        try {
            zoneId = ZoneId.of(zone);
        } catch (DateTimeException e) {
            throw ApiException.badRequest("Unknown time zone.");
        }
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"scoopy-orders.csv\"")
                .body(service.csv(q, status, zoneId).getBytes(StandardCharsets.UTF_8));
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
