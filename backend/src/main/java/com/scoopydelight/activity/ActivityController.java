package com.scoopydelight.activity;

import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/activity")
class ActivityController {
    record Entry(Long id, Instant at, String actor, String message) {
    }

    /** For changes that happen only in the browser (theme settings). */
    record NewEntry(@NotBlank @Size(max = 500) String message) {
    }

    private final ActivityRepository entries;
    private final ActivityService activity;

    ActivityController(ActivityRepository entries, ActivityService activity) {
        this.entries = entries;
        this.activity = activity;
    }

    @GetMapping
    PageResponse<Entry> list(Pageable page) {
        return PageResponse.of(entries.findAllByOrderByAtDescIdDesc(PageResponse.unsorted(page)),
                e -> new Entry(e.getId(), e.getAt(), e.getActorName(), e.getMessage()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    void add(@Valid @RequestBody NewEntry body, @AuthenticationPrincipal Jwt jwt) {
        activity.log(CurrentUser.id(jwt), body.message().trim());
    }
}
