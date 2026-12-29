package com.scoopydelight.slot;

import static org.assertj.core.api.Assertions.assertThat;

import com.scoopydelight.shop.ShopConfig;
import java.time.Instant;
import java.time.ZonedDateTime;
import org.junit.jupiter.api.Test;

class SlotTimesTest {
    private static final ShopConfig.Hours HOURS = ShopConfig.DEFAULT.hours();

    private static Instant at(String local) {
        return ZonedDateTime.parse(local + "+05:30[Asia/Kolkata]").toInstant();
    }

    @Test
    void openExactlyDuringOpeningHours() {
        // 2 January 2026 is a Friday, then Saturday and Sunday
        for (String open : new String[] {"2026-01-02T11:00:00", "2026-01-02T21:59:59", "2026-01-03T10:00:00", "2026-01-03T23:29:59", "2026-01-04T22:59:59"}) {
            assertThat(SlotService.isOpen(at(open), HOURS)).as(open).isTrue();
        }
        for (String closed : new String[] {"2026-01-02T10:59:59", "2026-01-02T22:00:00", "2026-01-03T09:59:59", "2026-01-03T23:30:00", "2026-01-04T23:00:00", "2026-01-05T00:30:00"}) {
            assertThat(SlotService.isOpen(at(closed), HOURS)).as(closed).isFalse();
        }
    }

    @Test
    void slotsStayInsideOpeningHoursAndGiveTheShopTime() {
        // Friday 20:20: 21:00 is only 40 minutes away, so Friday is over; Saturday runs 10:00 to 23:00
        var late = SlotService.starts(at("2026-01-02T20:20:00"), HOURS);
        assertThat(late).hasSize(13).startsWith(at("2026-01-03T10:00:00")).endsWith(at("2026-01-03T22:00:00"));
        // Friday 20:15: exactly 45 minutes is enough
        assertThat(SlotService.starts(at("2026-01-02T20:15:00"), HOURS)).startsWith(at("2026-01-02T21:00:00"));
        // Monday 01:00: the whole day, 11:00 to 22:00, and Tuesday
        assertThat(SlotService.starts(at("2026-01-05T01:00:00"), HOURS)).hasSize(22).startsWith(at("2026-01-05T11:00:00"));
    }
}
