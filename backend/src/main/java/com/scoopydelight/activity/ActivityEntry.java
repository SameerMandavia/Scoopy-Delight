package com.scoopydelight.activity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "activity_log")
public class ActivityEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Instant at;
    private UUID actorId;
    private String actorName;
    private String message;

    protected ActivityEntry() {
    }

    ActivityEntry(UUID actorId, String actorName, String message) {
        this.at = Instant.now();
        this.actorId = actorId;
        this.actorName = actorName;
        this.message = message;
    }

    public Long getId() { return id; }
    public Instant getAt() { return at; }
    public String getActorName() { return actorName; }
    public String getMessage() { return message; }
}
