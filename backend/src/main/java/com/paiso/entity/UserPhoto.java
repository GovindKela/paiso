package com.paiso.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/** One processed (resized, metadata-free) photo per user, keyed by the user's id. */
@Entity
@Table(name = "user_photos")
public class UserPhoto {

    @Id
    private UUID userId;

    @Column(nullable = false, length = 20)
    private String contentType;

    @Column(nullable = false)
    private byte[] data;

    @Column(nullable = false)
    private Instant updatedAt;

    protected UserPhoto() {
        // for JPA
    }

    public UserPhoto(UUID userId) {
        this.userId = userId;
    }

    public void replace(String contentType, byte[] data, Instant updatedAt) {
        this.contentType = contentType;
        this.data = data;
        this.updatedAt = updatedAt;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getContentType() {
        return contentType;
    }

    public byte[] getData() {
        return data;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
