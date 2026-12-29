package com.scoopydelight.common;

import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

public final class CurrentUser {
    private CurrentUser() {
    }

    /** The user id in the access token, or null for a guest. */
    public static UUID id(Jwt jwt) {
        return jwt == null ? null : UUID.fromString(jwt.getSubject());
    }

    /** Admin or kitchen: they run the shop, so they do not buy in it. */
    public static boolean isStaff(Jwt jwt) {
        return jwt != null && !"CUSTOMER".equals(jwt.getClaimAsString("role"));
    }

    public static boolean isAdmin(Jwt jwt) {
        return jwt != null && "ADMIN".equals(jwt.getClaimAsString("role"));
    }
}
