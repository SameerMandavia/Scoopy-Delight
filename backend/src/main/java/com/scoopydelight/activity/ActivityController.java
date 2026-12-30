package com.scoopydelight.activity;

import com.scoopydelight.activity.ActivitySearch.Entry;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/activity")
class ActivityController {
    /** For changes that happen only in the browser (theme settings). */
    record NewEntry(@NotBlank @Size(max = 500) String message) {
    }

    private final ActivitySearch entries;
    private final ActivityService activity;

    ActivityController(ActivitySearch entries, ActivityService activity) {
        this.entries = entries;
        this.activity = activity;
    }

    /** Newest first. */
    @GetMapping
    PageResponse<Entry> list(@RequestParam(required = false) String q, @RequestParam(required = false) ActivityKind kind,
            @RequestParam(required = false) String actor, @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "Asia/Kolkata") String zone, Pageable requested) {
        return entries.search(q, kind, actor, Filters.Days.of(from, to, zone), PageResponse.unsorted(requested));
    }

    /** Everybody who ever changed something, for the filter. */
    @GetMapping("/people")
    List<String> people() {
        return entries.people();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    void add(@Valid @RequestBody NewEntry body, @AuthenticationPrincipal Jwt jwt) {
        activity.log(CurrentUser.id(jwt), ActivityKind.THEMES, body.message().trim());
    }
}
