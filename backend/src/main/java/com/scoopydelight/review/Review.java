package com.scoopydelight.review;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reviews")
public class Review {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String flavourId;
    private UUID userId;
    private String authorName;
    private int rating;
    @Column(name = "body")
    private String text;
    private Instant createdAt;

    protected Review() {
    }

    Review(String flavourId, UUID userId, String authorName, int rating, String text) {
        this.flavourId = flavourId;
        this.userId = userId;
        this.authorName = authorName;
        this.rating = rating;
        this.text = text;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getFlavourId() { return flavourId; }
    public UUID getUserId() { return userId; }
    public String getAuthorName() { return authorName; }
    public int getRating() { return rating; }
    public String getText() { return text; }
    public Instant getCreatedAt() { return createdAt; }
}
