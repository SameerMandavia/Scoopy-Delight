package com.scoopydelight.activity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityRepository extends JpaRepository<ActivityEntry, Long> {
    Page<ActivityEntry> findAllByOrderByAtDescIdDesc(Pageable page);
}
