package com.scoopydelight.catalogue;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface FlavourRepository extends JpaRepository<Flavour, String> {
    Page<Flavour> findAllByOrderBySortOrder(Pageable page);

    /** SELECT ... FOR UPDATE: an admin edit and a buyer cannot overwrite each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Flavour f where f.id = :id")
    Optional<Flavour> lock(String id);
}
