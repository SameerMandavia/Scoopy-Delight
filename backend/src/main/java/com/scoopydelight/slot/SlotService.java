package com.scoopydelight.slot;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.config.AppProperties;
import com.scoopydelight.shop.Closing;
import com.scoopydelight.shop.ShopConfig.Hours;
import com.scoopydelight.shop.ShopSettings;
import java.sql.Timestamp;
import java.time.Clock;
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
    private final ShopSettings shop;
    private final Closing closing;

    SlotService(JdbcClient db, AppProperties props, Clock clock, ShopSettings shop, Closing closing) {
        this.closing = closing;
        this.shop = shop;
        this.db = db;
        this.capacity = props.slotCapacity();
        this.clock = clock;
    }

    /** Full hours only: the first slot starts when the shop opens or just after, the last ends when it closes or just before. */
    static List<Instant> starts(Instant now, Hours hours) {
        var starts = new ArrayList<Instant>();
        LocalDate today = now.atZone(SHOP_ZONE).toLocalDate();
        for (LocalDate day : List.of(today, today.plusDays(1))) {
            var times = hours.on(day.getDayOfWeek());
            if (times == null) {
                continue; // closed that day
            }
            int first = times.opens().getHour() + (times.opens().getMinute() > 0 ? 1 : 0);
            for (int hour = first; hour < times.closes().getHour(); hour++) {
                Instant start = day.atTime(hour, 0).atZone(SHOP_ZONE).toInstant();
                if (!start.isBefore(now.plus(NOTICE))) {
                    starts.add(start);
                }
            }
        }
        return starts;
    }

    static boolean isOpen(Instant now, Hours hours) {
        var local = now.atZone(SHOP_ZONE);
        var times = hours.on(local.getDayOfWeek());
        LocalTime time = local.toLocalTime();
        return times != null && !time.isBefore(times.opens()) && time.isBefore(times.closes());
    }

    /** The slots of the opening hours, without those while the shop is closed. */
    private List<Instant> available(Instant now) {
        var closed = closing.current();
        return starts(now, shop.current().hours()).stream().filter(s -> closed.isEmpty() || !closed.get().covers(s)).toList();
    }

    /** "Deliver now" only works while the shop is open. */
    public void requireOpen() {
        Instant now = clock.instant();
        if (closing.current().isPresent() || !isOpen(now, shop.current().hours())) {
            throw ApiException.conflict(available(now).isEmpty() ? "The shop is closed right now and takes no orders. Please come back later."
                    : "The shop is closed right now. Please pick a delivery time.");
        }
    }

    @Transactional(readOnly = true)
    public Times times() {
        Instant now = clock.instant();
        boolean open = closing.current().isEmpty() && isOpen(now, shop.current().hours());
        List<Instant> starts = available(now);
        var booked = new HashMap<Instant, Integer>();
        db.sql("SELECT slot_start, booked FROM delivery_slots WHERE slot_start >= :from")
                .param("from", Timestamp.from(now))
                .query(rs -> {
                    booked.put(rs.getTimestamp("slot_start").toInstant(), rs.getInt("booked"));
                });
        return new Times(open, starts.stream()
                .map(s -> new Slot(s, s.plus(LENGTH), Math.max(0, capacity - booked.getOrDefault(s, 0))))
                .toList());
    }

    /** Takes one place in the slot, or fails the whole order. Count and check are one statement, so a slot cannot be overbooked. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void book(Instant start) {
        if (!available(clock.instant()).contains(start)) {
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
