package com.scoopydelight.auth;

import com.scoopydelight.common.ApiException;
import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Slows password guessing: per email+address and per address. Kept in memory, which is enough for one server;
 * several servers would need a shared store such as Redis.
 */
@Component
public class LoginThrottle {
    static final int PER_ACCOUNT = 5;
    static final int PER_ADDRESS = 30;
    static final Duration WINDOW = Duration.ofMinutes(1);

    private record Window(long start, int count) {
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;

    @Autowired
    LoginThrottle() {
        this(Clock.systemUTC());
    }

    LoginThrottle(Clock clock) {
        this.clock = clock;
    }

    /** Counts the attempt BEFORE the password check, so parallel guesses cannot slip through. */
    public void attempt(String email, String address) {
        long now = clock.millis();
        if (windows.size() > 10_000) {
            windows.values().removeIf(w -> now - w.start() >= WINDOW.toMillis());
        }
        if (hit(address + "|" + email, now) > PER_ACCOUNT || hit(address, now) > PER_ADDRESS) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Please wait a minute and try again.");
        }
    }

    /** A correct password forgives the earlier typos. */
    void succeeded(String email, String address) {
        windows.remove(address + "|" + email);
        windows.computeIfPresent(address, (k, w) -> new Window(w.start(), w.count() - 1));
    }

    public void clear() {
        windows.clear();
    }

    private int hit(String key, long now) {
        return windows.merge(key, new Window(now, 1),
                (old, one) -> now - old.start() >= WINDOW.toMillis() ? one : new Window(old.start(), old.count() + 1)).count();
    }
}
