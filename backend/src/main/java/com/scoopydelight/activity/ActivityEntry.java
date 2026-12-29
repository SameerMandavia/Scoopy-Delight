package com.scoopydelight.activity;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
    @Enumerated(EnumType.STRING)
    private ActivityKind kind;

    protected ActivityEntry() {
    }

    ActivityEntry(UUID actorId, String actorName, ActivityKind kind, String message) {
        this.at = Instant.now();
        this.actorId = actorId;
        this.actorName = actorName;
        this.kind = kind;
        this.message = message;
    }
}
