package com.scoopydelight.catalogue;

import com.scoopydelight.common.ApiException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Optional;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/** The photos the admin adds. The browser makes them small before it sends them, so a few hundred kB is plenty. */
@Service
class FlavourPhotos {
    private static final int MAX_BYTES = 600_000;
    private static final int MAX_SIDE = 2000;

    private final JdbcTemplate jdbc;

    FlavourPhotos(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Replaces the photo of this flavour and gives the address of the new one. */
    String save(String flavourId, byte[] jpeg) {
        check(jpeg);
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO flavour_photos (id, flavour_id, bytes) VALUES (?, ?, ?)
                ON CONFLICT (flavour_id) DO UPDATE SET id = excluded.id, bytes = excluded.bytes""", id, flavourId, jpeg);
        return "/api/photos/" + id + ".jpg";
    }

    Optional<byte[]> find(UUID id) {
        return jdbc.query("SELECT bytes FROM flavour_photos WHERE id = ?", (rs, n) -> rs.getBytes("bytes"), id).stream().findFirst();
    }

    /** Looks at the file itself, not at its name. Only the header is read, so a huge picture in a small file does no harm. */
    private static void check(byte[] file) {
        if (file.length > MAX_BYTES) {
            throw ApiException.badRequest("The photo is too large. Use one under 600 kB.");
        }
        var broken = ApiException.badRequest("The photo is not a JPEG picture.");
        try (var in = ImageIO.createImageInputStream(new ByteArrayInputStream(file))) {
            var readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                throw broken;
            }
            var reader = readers.next();
            try {
                reader.setInput(in);
                if (!reader.getFormatName().equalsIgnoreCase("jpeg") || reader.getWidth(0) > MAX_SIDE || reader.getHeight(0) > MAX_SIDE) {
                    throw broken;
                }
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            throw broken;
        }
    }
}
