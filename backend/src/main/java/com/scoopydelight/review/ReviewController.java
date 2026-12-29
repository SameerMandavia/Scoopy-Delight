package com.scoopydelight.review;

import com.scoopydelight.auth.UserRepository;
import com.scoopydelight.catalogue.FlavourRepository;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ReviewController {
    /** The reviewer's id stays on the server; "mine" is all the screen needs. */
    record ReviewResponse(UUID id, String name, int rating, String text, Instant createdAt, boolean mine) {
        static ReviewResponse of(Review r, UUID viewer) {
            return new ReviewResponse(r.getId(), r.getAuthorName(), r.getRating(), r.getText(), r.getCreatedAt(),
                    r.getUserId().equals(viewer));
        }
    }

    /** For the home page: which flavour it is about, and no link to the reviewer's account. */
    record RecentReview(UUID id, String flavourId, String name, int rating, String text, Instant createdAt) {
    }

    record NewReview(@Min(value = 1, message = "Please choose a star rating.") @Max(5) int rating,
            @NotNull @Size(min = 10, max = 400, message = "Write 10 to 400 characters.") String text) {
        NewReview {
            text = text == null ? null : text.trim();
        }
    }

    private final ReviewRepository reviews;
    private final FlavourRepository flavours;
    private final UserRepository users;

    ReviewController(ReviewRepository reviews, FlavourRepository flavours, UserRepository users) {
        this.reviews = reviews;
        this.flavours = flavours;
        this.users = users;
    }

    @GetMapping("/api/flavours/{flavourId}/reviews")
    PageResponse<ReviewResponse> list(@PathVariable String flavourId, @AuthenticationPrincipal Jwt jwt, Pageable page) {
        if (!flavours.existsById(flavourId)) {
            throw ApiException.notFound("No such flavour.");
        }
        UUID viewer = CurrentUser.id(jwt);
        return PageResponse.of(reviews.findByFlavourIdOrderByCreatedAtDesc(flavourId, PageResponse.unsorted(page)),
                r -> ReviewResponse.of(r, viewer));
    }

    /** The six newest reviews of any flavour, good or bad. */
    @GetMapping("/api/reviews/recent")
    List<RecentReview> recent() {
        return reviews.findTop6ByOrderByCreatedAtDesc().stream()
                .map(r -> new RecentReview(r.getId(), r.getFlavourId(), r.getAuthorName(), r.getRating(), r.getText(), r.getCreatedAt()))
                .toList();
    }

    @PostMapping("/api/flavours/{flavourId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    ReviewResponse add(@PathVariable String flavourId, @Valid @RequestBody NewReview body, @AuthenticationPrincipal Jwt jwt) {
        if (CurrentUser.isStaff(jwt)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Staff accounts can’t write reviews.");
        }
        if (!flavours.existsById(flavourId)) {
            throw ApiException.notFound("No such flavour.");
        }
        UUID userId = CurrentUser.id(jwt);
        String name = users.findById(userId).orElseThrow(() -> ApiException.notFound("No such account.")).getName();
        var already = ApiException.conflict("You have already reviewed this flavour.");
        if (reviews.existsByUserIdAndFlavourId(userId, flavourId)) {
            throw already;
        }
        try {
            return ReviewResponse.of(reviews.saveAndFlush(new Review(flavourId, userId, name, body.rating(), body.text())), userId);
        } catch (DataIntegrityViolationException e) { // two requests at once: the unique key stops the second
            throw already;
        }
    }

    /** Your own review, or any review when you are the admin. */
    @DeleteMapping("/api/reviews/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        Review review = reviews.findById(id)
                .filter(r -> CurrentUser.isAdmin(jwt) || r.getUserId().equals(CurrentUser.id(jwt)))
                .orElseThrow(() -> ApiException.notFound("No such review."));
        reviews.delete(review);
    }
}
