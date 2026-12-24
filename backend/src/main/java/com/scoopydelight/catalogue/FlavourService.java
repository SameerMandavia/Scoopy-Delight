package com.scoopydelight.catalogue;

import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.FlavourDtos.FlavourResponse;
import com.scoopydelight.catalogue.FlavourDtos.FlavourUpdate;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.PageResponse;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FlavourService {
    private final FlavourRepository flavours;
    private final ActivityService activity;

    FlavourService(FlavourRepository flavours, ActivityService activity) {
        this.flavours = flavours;
        this.activity = activity;
    }

    @Transactional(readOnly = true)
    public PageResponse<FlavourResponse> list(Pageable page) {
        return PageResponse.of(flavours.findAllByOrderBySortOrder(PageResponse.unsorted(page)), FlavourResponse::of);
    }

    @Transactional
    public FlavourResponse update(String id, FlavourUpdate change, UUID actor) {
        Flavour f = flavours.lock(id).orElseThrow(() -> ApiException.notFound("No such flavour."));
        if (change.price() != null && change.price() != f.getPrice()) {
            activity.log(actor, f.getName() + " price ₹" + f.getPrice() + " → ₹" + change.price());
            f.changePrice(change.price());
        }
        if (change.stock() != null && change.stock() != f.getStock()) {
            activity.log(actor, f.getName() + " stock " + f.getStock() + " → " + change.stock());
            f.changeStock(change.stock());
        }
        if (change.soldOut() != null && change.soldOut() != f.isSoldOut()) {
            if (!change.soldOut() && f.getStock() == 0) {
                throw ApiException.conflict("Add stock to " + f.getName() + " first.");
            }
            f.changeSoldOut(change.soldOut());
            activity.log(actor, f.getName() + " marked " + (change.soldOut() ? "sold out" : "in stock"));
        }
        return FlavourResponse.of(f);
    }

    @Transactional
    public void reset(UUID actor) {
        flavours.findAll().forEach(Flavour::reset);
        activity.log(actor, "Menu reset to defaults");
    }
}
