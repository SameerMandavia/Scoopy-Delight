package com.scoopydelight.config;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app")
public record AppProperties(
        @NotBlank(message = "JWT_SECRET is missing. Run setup-db.ps1 first.")
        @Size(min = 32, message = "JWT_SECRET needs at least 32 characters.") String jwtSecret,
        Duration accessTokenTtl,
        Duration refreshTokenTtl,
        boolean cookieSecure,
        List<String> corsOrigins,
        String adminEmail,
        String adminPassword,
        @Min(value = 1, message = "SLOT_CAPACITY must be 1 or more.") int slotCapacity,
        @Min(value = 1, message = "BIRTHDAY_PERCENT must be 1 to 90.") @Max(value = 90, message = "BIRTHDAY_PERCENT must be 1 to 90.") int birthdayPercent,
        String mailApiKey,
        String mailFrom) {

    /** Where the shop's pages are, for links in emails: the first allowed origin. */
    public String siteUrl() {
        return corsOrigins.getFirst();
    }

    /** A developer's own computer, not the real shop. */
    public boolean onLocalhost() {
        return siteUrl().startsWith("http://localhost");
    }
}
