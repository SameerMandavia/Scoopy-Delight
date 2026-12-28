package com.scoopydelight.review;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    record Totals(String flavourId, long count, long stars) {
    }

    Page<Review> findByFlavourIdOrderByCreatedAtDesc(String flavourId, Pageable page);

    List<Review> findTop6ByOrderByCreatedAtDesc();

    boolean existsByUserIdAndFlavourId(UUID userId, String flavourId);

    /** One GROUP BY for the whole menu, instead of one query per flavour. */
    @Query("select new com.scoopydelight.review.ReviewRepository$Totals(r.flavourId, count(r), sum(r.rating)) from Review r group by r.flavourId")
    List<Totals> totals();
}
