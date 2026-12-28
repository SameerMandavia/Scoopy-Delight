package com.scoopydelight.address;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * A customer's saved addresses. Every query also filters by user_id, so nobody can reach another person's row.
 * Orders keep their own copy of the address: editing one here never changes an old order.
 */
@RestController
@RequestMapping("/api/me/addresses")
class AddressController {
    static final int MAX = 10;

    record Address(long id, String label, String customerName, String phone, String address, String pin, boolean isDefault) {
    }

    record AddressRequest(
            @NotBlank(message = "Give this address a name, like Home.") @Size(max = 30, message = "Address name can be 30 characters at most.") String label,
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String customerName,
            @NotNull @Pattern(regexp = "[6-9]\\d{9}", message = "Enter a valid 10-digit Indian mobile number (starts with 6-9).") String phone,
            @NotBlank(message = "Please enter your delivery address.") @Size(min = 10, max = 300, message = "Address must be 10 to 300 characters.") String address,
            @NotNull @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a valid 6-digit PIN code.") String pin,
            boolean isDefault) {
    }

    private final JdbcClient db;

    AddressController(JdbcClient db) {
        this.db = db;
    }

    @GetMapping
    List<Address> list(@AuthenticationPrincipal Jwt jwt) {
        return find(CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public List<Address> add(@Valid @RequestBody AddressRequest body, @AuthenticationPrincipal Jwt jwt) {
        UUID user = lock(jwt);
        int count = find(user).size();
        if (count >= MAX) {
            throw ApiException.conflict("You can save up to " + MAX + " addresses. Please delete one first.");
        }
        long id = db.sql("""
                        INSERT INTO addresses (user_id, label, customer_name, phone, address, pin)
                        VALUES (:user, :label, :name, :phone, :address, :pin) RETURNING id""")
                .param("user", user).param("label", body.label().trim()).param("name", body.customerName().trim())
                .param("phone", body.phone()).param("address", body.address().trim()).param("pin", body.pin())
                .query(Long.class).single();
        if (body.isDefault() || count == 0) {
            makeDefault(user, id);
        }
        return find(user);
    }

    @PutMapping("/{id}")
    @Transactional
    public List<Address> edit(@PathVariable long id, @Valid @RequestBody AddressRequest body, @AuthenticationPrincipal Jwt jwt) {
        UUID user = lock(jwt);
        int changed = db.sql("""
                        UPDATE addresses SET label = :label, customer_name = :name, phone = :phone, address = :address, pin = :pin
                         WHERE id = :id AND user_id = :user""")
                .param("user", user).param("id", id).param("label", body.label().trim()).param("name", body.customerName().trim())
                .param("phone", body.phone()).param("address", body.address().trim()).param("pin", body.pin())
                .update();
        if (changed == 0) {
            throw ApiException.notFound("We could not find that address.");
        }
        if (body.isDefault()) {
            makeDefault(user, id);
        }
        return find(user);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public List<Address> remove(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        UUID user = lock(jwt);
        if (db.sql("DELETE FROM addresses WHERE id = :id AND user_id = :user").param("id", id).param("user", user).update() == 0) {
            throw ApiException.notFound("We could not find that address.");
        }
        List<Address> left = find(user);
        if (!left.isEmpty() && left.stream().noneMatch(Address::isDefault)) {
            makeDefault(user, left.get(0).id()); // the default was deleted: the newest one takes over
            return find(user);
        }
        return left;
    }

    /** Changes for one user happen one after another, so the limit and the single default always hold. */
    private UUID lock(Jwt jwt) {
        UUID user = CurrentUser.id(jwt);
        db.sql("SELECT id FROM users WHERE id = :id FOR UPDATE").param("id", user).query(UUID.class).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please log in again."));
        return user;
    }

    private void makeDefault(UUID user, long id) {
        // two steps: the unique index would reject two defaults, even for a moment
        db.sql("UPDATE addresses SET is_default = false WHERE user_id = :user AND is_default").param("user", user).update();
        db.sql("UPDATE addresses SET is_default = true WHERE id = :id AND user_id = :user").param("id", id).param("user", user).update();
    }

    private List<Address> find(UUID user) {
        return db.sql("""
                        SELECT id, label, customer_name, phone, address, pin, is_default FROM addresses
                         WHERE user_id = :user ORDER BY is_default DESC, id DESC""")
                .param("user", user)
                .query((rs, n) -> new Address(rs.getLong("id"), rs.getString("label"), rs.getString("customer_name"),
                        rs.getString("phone"), rs.getString("address"), rs.getString("pin"), rs.getBoolean("is_default")))
                .list();
    }
}
