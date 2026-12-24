package com.scoopydelight.admin;

import com.scoopydelight.auth.AuthDtos.UserResponse;
import com.scoopydelight.auth.UserRepository;
import com.scoopydelight.common.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AdminCustomerController {
    private final UserRepository users;

    AdminCustomerController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/api/admin/customers")
    PageResponse<UserResponse> customers(Pageable page) {
        return PageResponse.of(users.findAllByOrderByCreatedAtDesc(page), UserResponse::of);
    }
}
