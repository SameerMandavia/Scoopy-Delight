package com.scoopydelight.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

/** The one shape of every paged list. */
public record PageResponse<T>(List<T> items, int page, int size, long total) {
    /** Drops any client-chosen sort, which could name columns that must stay private. */
    public static Pageable unsorted(Pageable page) {
        return PageRequest.of(page.getPageNumber(), page.getPageSize());
    }

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> map) {
        return new PageResponse<>(page.getContent().stream().map(map).toList(), page.getNumber(), page.getSize(), page.getTotalElements());
    }
}
