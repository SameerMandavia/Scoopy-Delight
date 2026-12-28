package com.scoopydelight.order;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {
    Optional<CustomerOrder> findByCode(String code);

    Optional<CustomerOrder> findByIdempotencyKey(UUID key);

    Page<CustomerOrder> findByUserIdOrderByPlacedAtDesc(UUID userId, Pageable page);

    /** The kitchen's list: what has to be ready first comes first. */
    @Query("select o from CustomerOrder o where o.status in :statuses and coalesce(o.slotStart, o.placedAt) > :since order by coalesce(o.slotStart, o.placedAt), o.id")
    List<CustomerOrder> findByDueTime(Collection<OrderStatus> statuses, Instant since);

    /** Locked, so two admins cannot cancel (and restock) the same order twice. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CustomerOrder o where o.code in :codes order by o.id")
    List<CustomerOrder> lockByCodes(List<String> codes);

    void deleteBySampleTrue();
}
