package com.scoopydelight.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** The one shape of every paged list. */
public record PageResponse<T>(List<T> items, int page, int size, long total) {
    public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> map) {
        return new PageResponse<>(page.getContent().stream().map(map).toList(), page.getNumber(), page.getSize(), page.getTotalElements());
    }
}
