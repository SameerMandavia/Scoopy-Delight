package com.scoopydelight.catalogue;

import com.scoopydelight.catalogue.FlavourDtos.FlavourForm;
import com.scoopydelight.catalogue.FlavourDtos.FlavourResponse;
import com.scoopydelight.catalogue.FlavourDtos.FlavourUpdate;
import com.scoopydelight.common.CurrentUser;
import com.scoopydelight.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
class FlavourController {
    private final FlavourService service;

    FlavourController(FlavourService service) {
        this.service = service;
    }

    @GetMapping("/api/flavours")
    PageResponse<FlavourResponse> list(@PageableDefault(size = 100) Pageable page) {
        return service.list(page);
    }

    @PatchMapping("/api/admin/flavours/{id}")
    FlavourResponse update(@PathVariable String id, @Valid @RequestBody FlavourUpdate change, @AuthenticationPrincipal Jwt jwt) {
        return service.update(id, change, CurrentUser.id(jwt));
    }

    @PostMapping("/api/admin/flavours")
    @ResponseStatus(HttpStatus.CREATED)
    FlavourResponse add(@Valid @RequestBody FlavourForm form, @AuthenticationPrincipal Jwt jwt) {
        return service.add(form, CurrentUser.id(jwt));
    }

    @PutMapping("/api/admin/flavours/{id}")
    FlavourResponse edit(@PathVariable String id, @Valid @RequestBody FlavourForm form, @AuthenticationPrincipal Jwt jwt) {
        return service.edit(id, form, CurrentUser.id(jwt));
    }

    @PostMapping("/api/admin/flavours/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@AuthenticationPrincipal Jwt jwt) {
        service.reset(CurrentUser.id(jwt));
    }
}
