package com.scoopydelight.catalogue;

import com.scoopydelight.common.ApiException;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PhotoController {
    private final FlavourPhotos photos;

    PhotoController(FlavourPhotos photos) {
        this.photos = photos;
    }

    /** What is behind an address never changes, so a browser asks only once. */
    @GetMapping("/api/photos/{id}.jpg")
    ResponseEntity<byte[]> photo(@PathVariable UUID id) {
        byte[] bytes = photos.find(id).orElseThrow(() -> ApiException.notFound("No such flavour."));
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable()).body(bytes);
    }
}
