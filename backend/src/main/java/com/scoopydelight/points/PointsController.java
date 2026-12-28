package com.scoopydelight.points;

import com.scoopydelight.common.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PointsController {
    private final PointsService points;

    PointsController(PointsService points) {
        this.points = points;
    }

    @GetMapping("/api/me/points")
    PointsService.Points mine(@AuthenticationPrincipal Jwt jwt) {
        return points.of(CurrentUser.id(jwt));
    }
}
