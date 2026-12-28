package com.scoopydelight.birthday;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.config.AppProperties;
import com.scoopydelight.slot.SlotService;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** One personal coupon a year, from three days before the birthday to three days after. */
@Service
public class BirthdayService {
    static final int DAYS_AROUND = 3;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O, 1/I

    public record Treat(String code, int percent, LocalDate until, boolean used) {
    }

    /** month and day are null until the customer tells us; treat is null outside the birthday week. */
    public record Birthday(Integer month, Integer day, int percent, Treat treat) {
    }

    private final JdbcClient db;
    private final Clock clock;
    private final int percent;

    BirthdayService(JdbcClient db, Clock clock, AppProperties props) {
        this.db = db;
        this.clock = clock;
        this.percent = props.birthdayPercent();
    }

    /** The birthday whose week we are in, if any. 29 February counts as 28 in the other years. */
    static Optional<LocalDate> near(MonthDay birthday, LocalDate today) {
        return IntStream.rangeClosed(today.getYear() - 1, today.getYear() + 1).mapToObj(birthday::atYear)
                .filter(d -> Math.abs(ChronoUnit.DAYS.between(d, today)) <= DAYS_AROUND).findFirst();
    }

    /** The coupon is made the first time the customer looks during the birthday week. */
    @Transactional
    public Birthday of(UUID user) {
        // locked, so two open tabs cannot both make the coupon
        MonthDay birthday = db.sql("SELECT birth_month, birth_day FROM users WHERE id = :user FOR UPDATE").param("user", user)
                .query((rs, n) -> Optional.ofNullable(rs.getObject(1, Integer.class)).map(m -> {
                    try {
                        return MonthDay.of(m, rs.getInt(2));
                    } catch (java.sql.SQLException e) {
                        throw new IllegalStateException(e);
                    }
                })).optional().flatMap(b -> b).orElse(null);
        if (birthday == null) {
            return new Birthday(null, null, percent, null);
        }
        LocalDate today = LocalDate.now(clock.withZone(SlotService.SHOP_ZONE));
        Treat treat = near(birthday, today).map(date -> {
            if (find(user, date.getYear()).isEmpty()) {
                create(user, date);
            }
            return find(user, date.getYear()).filter(t -> !t.until().isBefore(today)).orElse(null);
        }).orElse(null);
        return new Birthday(birthday.getMonthValue(), birthday.getDayOfMonth(), percent, treat);
    }

    private Optional<Treat> find(UUID user, int year) {
        return db.sql("""
                        SELECT c.code, c.percent, c.expires_on, c.used FROM birthday_treats b JOIN coupons c ON c.code = b.coupon_code
                         WHERE b.user_id = :user AND b.year = :year""").param("user", user).param("year", year)
                .query((rs, n) -> new Treat(rs.getString(1), rs.getInt(2), rs.getObject(3, LocalDate.class), rs.getInt(4) > 0)).optional();
    }

    private void create(UUID user, LocalDate birthday) {
        var code = new StringBuilder("BDAY");
        RANDOM.ints(8, 0, ALPHABET.length()).forEach(i -> code.append(ALPHABET.charAt(i)));
        db.sql("INSERT INTO coupons (code, percent, expires_on, usage_limit) VALUES (:code, :percent, :until, 1)")
                .param("code", code.toString()).param("percent", percent).param("until", birthday.plusDays(DAYS_AROUND)).update();
        db.sql("INSERT INTO birthday_treats (user_id, year, coupon_code) VALUES (:user, :year, :code)")
                .param("user", user).param("year", birthday.getYear()).param("code", code.toString()).update();
    }

    @Transactional
    public Birthday save(UUID user, int month, int day) {
        try {
            MonthDay.of(month, day);
        } catch (DateTimeException e) {
            throw ApiException.badRequest("That date does not exist.");
        }
        db.sql("UPDATE users SET birth_month = :month, birth_day = :day WHERE id = :user")
                .param("month", month).param("day", day).param("user", user).update();
        return of(user);
    }

    public void forget(UUID user) {
        db.sql("UPDATE users SET birth_month = NULL, birth_day = NULL WHERE id = :user").param("user", user).update();
    }
}
