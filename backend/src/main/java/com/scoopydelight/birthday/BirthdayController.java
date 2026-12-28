package com.scoopydelight.birthday;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/birthday")
class BirthdayController {
    record Date(int month, int day) {
    }

    private final BirthdayService birthdays;

    BirthdayController(BirthdayService birthdays) {
        this.birthdays = birthdays;
    }

    @GetMapping
    BirthdayService.Birthday mine(@AuthenticationPrincipal Jwt jwt) {
        return birthdays.of(CurrentUser.id(jwt));
    }

    @PutMapping
    BirthdayService.Birthday save(@RequestBody Date body, @AuthenticationPrincipal Jwt jwt) {
        if (CurrentUser.isAdmin(jwt)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin accounts can’t place orders.");
        }
        return birthdays.save(CurrentUser.id(jwt), body.month(), body.day());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void forget(@AuthenticationPrincipal Jwt jwt) {
        birthdays.forget(CurrentUser.id(jwt));
    }
}
