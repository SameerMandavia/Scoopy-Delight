package com.scoopydelight.staff;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.auth.AuthDtos.PasswordRequest;
import com.scoopydelight.auth.AuthDtos.SignupRequest;
import com.scoopydelight.auth.AuthDtos.UserResponse;
import com.scoopydelight.auth.AuthService;
import com.scoopydelight.auth.Role;
import com.scoopydelight.auth.User;
import com.scoopydelight.auth.UserRepository;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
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

/** Logins for the people in the kitchen. An admin account cannot be made, changed or removed here. */
@RestController
@RequestMapping("/api/admin/staff")
class StaffController {
    private final UserRepository users;
    private final AuthService auth;
    private final ActivityService activity;

    StaffController(UserRepository users, AuthService auth, ActivityService activity) {
        this.users = users;
        this.auth = auth;
        this.activity = activity;
    }

    @GetMapping
    List<UserResponse> list() {
        return users.findByRoleInOrderByCreatedAt(List.of(Role.ADMIN, Role.KITCHEN)).stream().map(UserResponse::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserResponse add(@Valid @RequestBody SignupRequest body, @AuthenticationPrincipal Jwt jwt) {
        User user = auth.create(body, Role.KITCHEN);
        activity.log(CurrentUser.id(jwt), ActivityKind.STAFF, "Added a kitchen login for " + user.getName());
        return UserResponse.of(user);
    }

    /** Ends the open logins of this person too. */
    @PutMapping("/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void password(@PathVariable UUID id, @Valid @RequestBody PasswordRequest body, @AuthenticationPrincipal Jwt jwt) {
        User user = kitchen(id);
        auth.changePassword(user.getId(), body.password());
        activity.log(CurrentUser.id(jwt), ActivityKind.STAFF, "New password for " + user.getName());
    }

    /** What this person did stays in the activity list, under their name. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        User user = kitchen(id);
        users.delete(user);
        activity.log(CurrentUser.id(jwt), ActivityKind.STAFF, "Removed the kitchen login of " + user.getName());
    }

    private User kitchen(UUID id) {
        return users.findById(id).filter(u -> u.getRole() == Role.KITCHEN).orElseThrow(() -> ApiException.notFound("No such staff login."));
    }
}
