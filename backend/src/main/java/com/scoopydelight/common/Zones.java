package com.scoopydelight.common;

import java.time.ZoneId;

public final class Zones {
    private Zones() {
    }

    /**
     * Only names like Asia/Kolkata. Java also reads "UTC+5", but Postgres reads the same text the other way round
     * (5 hours behind), so reports would silently use the wrong days. The old SystemV names are unknown to Postgres.
     */
    public static ZoneId named(String zone) {
        if (!ZoneId.getAvailableZoneIds().contains(zone) || zone.startsWith("SystemV/")) {
            throw ApiException.badRequest("Unknown time zone. Use a name like Asia/Kolkata.");
        }
        return ZoneId.of(zone);
    }
}
