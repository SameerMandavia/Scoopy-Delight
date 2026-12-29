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

    static final String PASSWORD = "(?=.*[A-Za-z])(?=.*\\d).{8,}";

    /** BCrypt only reads the first 72 bytes. */
    private static boolean shortEnough(String password) {
        return password == null || password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    public record SignupRequest(
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String name,
            @NotBlank(message = "Please enter your email.") @Size(max = 254) @Pattern(regexp = EMAIL, message = "Enter a valid email address.") String email,
            @NotBlank(message = "Please choose a password.")
            @Pattern(regexp = PASSWORD, message = "Use at least 8 characters with a letter and a number.") String password) {

        @AssertTrue(message = "Password is too long.")
        public boolean isPasswordShortEnough() {
            return shortEnough(password);
        }
    }

    public record ForgotRequest(
            @NotBlank(message = "Please enter your email.") @Size(max = 254) @Pattern(regexp = EMAIL, message = "Enter a valid email address.") String email) {
    }

    public record ResetRequest(
            @NotBlank(message = "This link is no longer valid. Please ask for a new one.") @Size(max = 100, message = "This link is no longer valid. Please ask for a new one.") String token,
            @NotBlank(message = "Please choose a password.")
            @Pattern(regexp = PASSWORD, message = "Use at least 8 characters with a letter and a number.") String password) {

        @AssertTrue(message = "Password is too long.")
        public boolean isPasswordShortEnough() {
            return shortEnough(password);
        }
    }

    public record PasswordRequest(
            @NotBlank(message = "Please choose a password.")
            @Pattern(regexp = PASSWORD, message = "Use at least 8 characters with a letter and a number.") String password) {

        @AssertTrue(message = "Password is too long.")
        public boolean isPasswordShortEnough() {
            return shortEnough(password);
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
