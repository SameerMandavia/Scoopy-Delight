package com.scoopydelight;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** A clock the tests can set, so they pass at any time of day. */
public class TestClock extends Clock {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private volatile Instant now = Instant.now();

    /** Today at this hour in the shop's time zone. */
    public void setHour(int hour) {
        now = LocalDate.now(INDIA).atTime(hour, 0).atZone(INDIA).toInstant();
    }

    public void setDate(LocalDate day) {
        now = day.atTime(12, 0).atZone(INDIA).toInstant();
    }

    @Override
    public Instant instant() {
        return now;
    }

    @Override
    public ZoneId getZone() {
        return INDIA;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return Clock.fixed(now, zone);
    }
}
