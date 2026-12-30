package com.scoopydelight.review;

import com.scoopydelight.catalogue.Ratings;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ReviewRepository extends JpaRepository<Review, UUID>, Ratings {
    Page<Review> findByFlavourIdOrderByCreatedAtDesc(String flavourId, Pageable page);

    List<Review> findTop6ByOrderByCreatedAtDesc();

    boolean existsByUserIdAndFlavourId(UUID userId, String flavourId);

    /** One GROUP BY for the whole menu, instead of one query per flavour. */
    @Query("select new com.scoopydelight.catalogue.Ratings$Total(r.flavourId, count(r), sum(r.rating)) from Review r group by r.flavourId")
    @Override
    List<Total> totals();
}
