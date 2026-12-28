package com.scoopydelight.slot;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.ZonedDateTime;
import org.junit.jupiter.api.Test;

class SlotTimesTest {
    private static Instant at(String local) {
        return ZonedDateTime.parse(local + "+05:30[Asia/Kolkata]").toInstant();
    }

    @Test
    void slotsStayInsideOpeningHoursAndGiveTheShopTime() {
        // Friday 20:20: 21:00 is only 40 minutes away, so Friday is over; Saturday runs 10:00 to 23:00
        var late = SlotService.starts(at("2026-01-02T20:20:00"));
        assertThat(late).hasSize(13).startsWith(at("2026-01-03T10:00:00")).endsWith(at("2026-01-03T22:00:00"));
        // Friday 20:15: exactly 45 minutes is enough
        assertThat(SlotService.starts(at("2026-01-02T20:15:00"))).startsWith(at("2026-01-02T21:00:00"));
        // Monday 01:00: the whole day, 11:00 to 22:00, and Tuesday
        assertThat(SlotService.starts(at("2026-01-05T01:00:00"))).hasSize(22).startsWith(at("2026-01-05T11:00:00"));
    }
}
