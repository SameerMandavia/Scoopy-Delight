package com.scoopydelight.address;

import com.scoopydelight.address.AddressService.Address;
import com.scoopydelight.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
 * A customer's saved addresses.
 * Orders keep their own copy of the address: editing one here never changes an old order.
 */
@RestController
@RequestMapping("/api/me/addresses")
class AddressController {
    record AddressRequest(
            @NotBlank(message = "Give this address a name, like Home.") @Size(max = 30, message = "Address name can be 30 characters at most.") String label,
            @NotBlank(message = "Please enter your name.") @Size(min = 2, max = 80, message = "Name must be 2 to 80 characters.") String customerName,
            @NotNull @Pattern(regexp = "[6-9]\\d{9}", message = "Enter a valid 10-digit Indian mobile number (starts with 6-9).") String phone,
            @NotBlank(message = "Please enter your delivery address.") @Size(min = 10, max = 300, message = "Address must be 10 to 300 characters.") String address,
            @NotNull @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a valid 6-digit PIN code.") String pin,
            boolean isDefault) {
    }

    private final AddressService addresses;

    AddressController(AddressService addresses) {
        this.addresses = addresses;
    }

    @GetMapping
    List<Address> list(@AuthenticationPrincipal Jwt jwt) {
        return addresses.find(CurrentUser.id(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    List<Address> add(@Valid @RequestBody AddressRequest body, @AuthenticationPrincipal Jwt jwt) {
        return addresses.add(CurrentUser.id(jwt), body);
    }

    @PutMapping("/{id}")
    List<Address> edit(@PathVariable long id, @Valid @RequestBody AddressRequest body, @AuthenticationPrincipal Jwt jwt) {
        return addresses.edit(CurrentUser.id(jwt), id, body);
    }

    @DeleteMapping("/{id}")
    List<Address> remove(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return addresses.remove(CurrentUser.id(jwt), id);
    }
}
