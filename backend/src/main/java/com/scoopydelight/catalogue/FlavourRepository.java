package com.scoopydelight.catalogue;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface FlavourRepository extends JpaRepository<Flavour, String> {
    Page<Flavour> findAllByOrderBySortOrder(Pageable page);

    boolean existsByNameIgnoreCaseAndIdNot(String name, String id);

    @Query("select coalesce(max(f.sortOrder), 0) from Flavour f")
    int lastPlace();

    /** SELECT ... FOR UPDATE: an admin edit and a buyer cannot overwrite each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Flavour f where f.id = :id")
    Optional<Flavour> lock(String id);

    /**
     * Check and decrement in ONE statement, so two buyers can never both get the last scoop.
     * Returns 0 rows changed when there is not enough.
     */
    @Modifying
    @Query("""
            update Flavour f
               set f.stock = f.stock - :n,
                   f.soldOut = case when f.stock = :n then true else false end,
                   f.updatedAt = instant
             where f.id = :id and f.hidden = false and f.soldOut = false and f.stock >= :n""")
    int take(String id, int n);

    @Modifying
    @Query("""
            update Flavour f
               set f.soldOut = case when f.stock = 0 then false else f.soldOut end,
                   f.stock = f.stock + :n,
                   f.updatedAt = instant
             where f.id = :id""")
    void putBack(String id, int n);
}
