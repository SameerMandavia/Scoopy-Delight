package com.scoopydelight.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** The one shape of every paged list. */
public record PageResponse<T>(List<T> items, int page, int size, long total) {
    /** Drops any client-chosen sort, which could name columns that must stay private. */
    public static Pageable unsorted(Pageable page) {
        return sorted(page, Sort.unsorted());
    }

    /** Our sort, never the client's. Hibernate counts skipped rows in an int, so a page beyond that does not exist. */
    public static Pageable sorted(Pageable page, Sort sort) {
        if (page.getOffset() + page.getPageSize() > Integer.MAX_VALUE) {
            throw ApiException.badRequest("That page number is too high.");
        }
        return PageRequest.of(page.getPageNumber(), page.getPageSize(), sort);
    }

    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> map) {
        return new PageResponse<>(page.getContent().stream().map(map).toList(), page.getNumber(), page.getSize(), page.getTotalElements());
    }
}
