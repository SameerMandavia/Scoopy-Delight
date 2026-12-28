package com.scoopydelight.slot;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SlotController {
    private final SlotService slots;

    SlotController(SlotService slots) {
        this.slots = slots;
    }

    @GetMapping("/api/slots")
    List<SlotService.Slot> open() {
        return slots.open();
    }
}
