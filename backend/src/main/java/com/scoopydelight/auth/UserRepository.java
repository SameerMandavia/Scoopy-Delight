package com.scoopydelight.auth;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);

    List<User> findByRoleInOrderByCreatedAt(Collection<Role> roles);

    @Modifying
    @Query("update User u set u.passwordHash = :hash where u.id = :id")
    void changePassword(UUID id, String hash);

    Page<User> findAllByOrderByCreatedAtDesc(Pageable page);
}
