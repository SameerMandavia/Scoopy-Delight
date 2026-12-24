package com.scoopydelight.auth;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {
    static final String EMAIL = "\\s*\\S+@\\S+\\.\\S+\\s*";

    private AuthDtos() {
    }

    public record SignupRequest(
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String name,
            @NotBlank(message = "Please enter your email.") @Size(max = 254) @Pattern(regexp = EMAIL, message = "Enter a valid email address.") String email,
            @NotBlank(message = "Please choose a password.")
            @Pattern(regexp = "(?=.*[A-Za-z])(?=.*\\d).{8,}", message = "Use at least 8 characters with a letter and a number.") String password) {

        /** BCrypt only reads the first 72 bytes. */
        @AssertTrue(message = "Password is too long.")
        public boolean isPasswordShortEnough() {
            return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }

    public record LoginRequest(
            @NotBlank(message = "Please enter your email.") @Size(max = 254) String email,
            @NotBlank(message = "Please enter your password.") @Size(max = 200) String password) {
    }

    public record UserResponse(UUID id, String name, String email, Role role, Instant createdAt) {
        public static UserResponse of(User u) {
            return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getCreatedAt());
        }
    }

    public record AuthResponse(String accessToken, UserResponse user) {
    }
}
