package com.scoopydelight.activity;

import com.scoopydelight.auth.UserRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityService {
    private final ActivityRepository entries;
    private final UserRepository users;

    ActivityService(ActivityRepository entries, UserRepository users) {
        this.entries = entries;
        this.users = users;
    }

    /** Write a change as "Mint Chip stock 40 → 4": what, the old value, the new one. Joins the caller's transaction, so a rolled back change leaves no log line. */
    @Transactional
    public void log(UUID actorId, ActivityKind kind, String message) {
        String name = users.findById(actorId).map(u -> u.getName()).orElse("Admin");
        String text = message.length() > 500 ? message.substring(0, 497) + "..." : message;
        entries.save(new ActivityEntry(actorId, name, kind, text));
    }
}
