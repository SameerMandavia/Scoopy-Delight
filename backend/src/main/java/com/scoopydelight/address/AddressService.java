package com.scoopydelight.address;

import com.scoopydelight.address.AddressController.AddressRequest;
import com.scoopydelight.common.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Every query also filters by user_id, so nobody can reach another person's row. */
@Service
class AddressService {
    private static final int MAX = 10;

    record Address(long id, String label, String customerName, String phone, String address, String pin, boolean isDefault) {
    }

    private final JdbcClient db;

    AddressService(JdbcClient db) {
        this.db = db;
    }

    @Transactional
    public List<Address> add(UUID user, AddressRequest body) {
        lock(user);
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

    @Transactional
    public List<Address> edit(UUID user, long id, AddressRequest body) {
        lock(user);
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

    @Transactional
    public List<Address> remove(UUID user, long id) {
        lock(user);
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
    private void lock(UUID user) {
        db.sql("SELECT id FROM users WHERE id = :id FOR UPDATE").param("id", user).query(UUID.class).optional()
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please log in again."));
    }

    private void makeDefault(UUID user, long id) {
        // two steps: the unique index would reject two defaults, even for a moment
        db.sql("UPDATE addresses SET is_default = false WHERE user_id = :user AND is_default").param("user", user).update();
        db.sql("UPDATE addresses SET is_default = true WHERE id = :id AND user_id = :user").param("id", id).param("user", user).update();
    }

    List<Address> find(UUID user) {
        return db.sql("""
                        SELECT id, label, customer_name, phone, address, pin, is_default FROM addresses
                         WHERE user_id = :user ORDER BY is_default DESC, id DESC""")
                .param("user", user)
                .query((rs, n) -> new Address(rs.getLong("id"), rs.getString("label"), rs.getString("customer_name"),
                        rs.getString("phone"), rs.getString("address"), rs.getString("pin"), rs.getBoolean("is_default")))
                .list();
    }
}
