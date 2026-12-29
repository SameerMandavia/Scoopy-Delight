package com.scoopydelight.common;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Locale;

/** What the admin lists share: search text and a range of days. */
public final class Filters {
    private Filters() {
    }

    /** For "lower(column) LIKE": finds the text anywhere; no text finds everything. A typed % or _ is an ordinary character. */
    public static String like(String q) {
        String text = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    /** From the first moment of one day to the end of another; an open side has no limit. */
    public record Days(Instant since, Instant until) {
        private static final int FIRST = 1970;
        private static final int LAST = 2100; // Postgres cannot store every date Java can

        public static Days of(LocalDate from, LocalDate to, String zone) {
            ZoneId at = Zones.named(zone);
            LocalDate first = possible(from == null ? LocalDate.of(FIRST, 1, 1) : from);
            LocalDate last = possible(to == null ? LocalDate.of(LAST, 12, 31) : to);
            return new Days(first.atStartOfDay(at).toInstant(), last.plusDays(1).atStartOfDay(at).toInstant());
        }

        private static LocalDate possible(LocalDate day) {
            if (day.getYear() < FIRST || day.getYear() > LAST) {
                throw ApiException.badRequest("That date is too far away.");
            }
            return day;
        }

        public Timestamp sinceSql() {
            return Timestamp.from(since);
        }

        public Timestamp untilSql() {
            return Timestamp.from(until);
        }
    }
}
