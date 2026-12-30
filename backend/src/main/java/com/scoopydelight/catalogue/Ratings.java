package com.scoopydelight.catalogue;

import java.util.List;

/** What the menu needs to know about reviews. The review package answers it, so the menu does not depend on that package. */
public interface Ratings {
    record Total(String flavourId, long count, long stars) {
    }

    List<Total> totals();
}
