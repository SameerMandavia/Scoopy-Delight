package com.scoopydelight.slot;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.config.AppProperties;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.TreeMap;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** One-hour delivery slots for today and tomorrow, inside opening hours, with a limit on orders per slot. */
@Service
public class SlotService {
    public record Slot(Instant start, Instant end, int left) {
    }

    /** openNow: whether "deliver now" is possible. */
    public record Times(boolean openNow, List<Slot> slots) {
    }

    public static final ZoneId SHOP_ZONE = ZoneId.of("Asia/Kolkata");
    private static final Duration LENGTH = Duration.ofHours(1);
    private static final Duration NOTICE = Duration.ofMinutes(45); // time to scoop, pack and ride

    private final JdbcClient db;
    private final int capacity;
    private final Clock clock;

    SlotService(JdbcClient db, AppProperties props, Clock clock) {
        this.db = db;
        this.capacity = props.slotCapacity();
        this.clock = clock;
    }

    /** Same hours as frontend/src/data/config.js. The last slot ends when the shop closes, or just before. */
    static List<Instant> starts(Instant now) {
        var starts = new ArrayList<Instant>();
        LocalDate today = now.atZone(SHOP_ZONE).toLocalDate();
        for (LocalDate day : List.of(today, today.plusDays(1))) {
            boolean weekend = day.getDayOfWeek() == DayOfWeek.SATURDAY || day.getDayOfWeek() == DayOfWeek.SUNDAY;
            int open = weekend ? 10 : 11;
            int close = weekend ? 23 : 22;
            for (int hour = open; hour < close; hour++) {
                Instant start = day.atTime(hour, 0).atZone(SHOP_ZONE).toInstant();
                if (!start.isBefore(now.plus(NOTICE))) {
                    starts.add(start);
                }
            }
        }
        return starts;
    }

    /** Opening hours as in frontend/src/data/config.js: Mon-Fri 11:00-22:00, Sat 10:00-23:30, Sun 10:00-23:00. */
    static boolean isOpen(Instant now) {
        var local = now.atZone(SHOP_ZONE);
        LocalTime opens = LocalTime.of(11, 0);
        LocalTime closes = LocalTime.of(22, 0);
        if (local.getDayOfWeek() == DayOfWeek.SATURDAY) {
            opens = LocalTime.of(10, 0);
            closes = LocalTime.of(23, 30);
        } else if (local.getDayOfWeek() == DayOfWeek.SUNDAY) {
            opens = LocalTime.of(10, 0);
            closes = LocalTime.of(23, 0);
        }
        LocalTime time = local.toLocalTime();
        return !time.isBefore(opens) && time.isBefore(closes);
    }

    /** "Deliver now" only works while the shop is open. */
    public void requireOpen() {
        if (!isOpen(clock.instant())) {
            throw ApiException.conflict("The shop is closed right now. Please pick a delivery time.");
        }
    }

    @Transactional(readOnly = true)
    public Times times() {
        Instant now = clock.instant();
        List<Instant> starts = starts(now);
        var booked = new HashMap<Instant, Integer>();
        db.sql("SELECT slot_start, booked FROM delivery_slots WHERE slot_start >= :from")
                .param("from", Timestamp.from(starts.get(0)))
                .query(rs -> {
                    booked.put(rs.getTimestamp("slot_start").toInstant(), rs.getInt("booked"));
                });
        return new Times(isOpen(now), starts.stream()
                .map(s -> new Slot(s, s.plus(LENGTH), Math.max(0, capacity - booked.getOrDefault(s, 0))))
                .toList());
    }

    /** Takes one place in the slot, or fails the whole order. Count and check are one statement, so a slot cannot be overbooked. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void book(Instant start) {
        if (!starts(clock.instant()).contains(start)) {
            throw ApiException.conflict("That delivery time is no longer available. Please pick another one.");
        }
        int changed = db.sql("""
                        INSERT INTO delivery_slots AS s (slot_start, booked) VALUES (:start, 1)
                        ON CONFLICT (slot_start) DO UPDATE SET booked = s.booked + 1 WHERE s.booked < :capacity""")
                .param("start", Timestamp.from(start)).param("capacity", capacity).update();
        if (changed == 0) {
            throw ApiException.conflict("That delivery time just filled up. Please pick another one.");
        }
    }

    /** Cancelled orders give their place back. In time order, so two admins cannot deadlock. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void release(Collection<Instant> starts) {
        var counts = new TreeMap<Instant, Integer>();
        starts.forEach(s -> counts.merge(s, 1, Integer::sum));
        counts.forEach((start, n) -> db.sql("UPDATE delivery_slots SET booked = greatest(0, booked - :n) WHERE slot_start = :start")
                .param("n", n).param("start", Timestamp.from(start)).update());
    }
}
