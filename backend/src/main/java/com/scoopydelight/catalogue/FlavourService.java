package com.scoopydelight.catalogue;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.FlavourDtos.FlavourResponse;
import com.scoopydelight.catalogue.FlavourDtos.FlavourUpdate;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.review.ReviewRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FlavourService {
    private final FlavourRepository flavours;
    private final ActivityService activity;
    private final ReviewRepository reviews;

    FlavourService(FlavourRepository flavours, ActivityService activity, ReviewRepository reviews) {
        this.reviews = reviews;
        this.flavours = flavours;
        this.activity = activity;
    }

    @Transactional(readOnly = true)
    public PageResponse<FlavourResponse> list(Pageable page) {
        var rated = rated();
        return PageResponse.of(flavours.findAllByOrderBySortOrder(PageResponse.unsorted(page)), rated);
    }

    @Transactional
    public FlavourResponse update(String id, FlavourUpdate change, UUID actor) {
        Flavour f = flavours.lock(id).orElseThrow(() -> ApiException.notFound("No such flavour."));
        if (change.price() != null && change.price() != f.getPrice()) {
            activity.log(actor, ActivityKind.MENU, f.getName() + " price ₹" + f.getPrice() + " → ₹" + change.price());
            f.changePrice(change.price());
        }
        if (change.stock() != null && change.stock() != f.getStock()) {
            activity.log(actor, ActivityKind.MENU, f.getName() + " stock " + f.getStock() + " → " + change.stock());
            f.changeStock(change.stock());
        }
        if (change.soldOut() != null && change.soldOut() != f.isSoldOut()) {
            if (!change.soldOut() && f.getStock() == 0) {
                throw ApiException.conflict("Add stock to " + f.getName() + " first.");
            }
            f.changeSoldOut(change.soldOut());
            activity.log(actor, ActivityKind.MENU, f.getName() + (change.soldOut() ? " in stock → sold out" : " sold out → in stock"));
        }
        return rated().apply(f);
    }

    /** The average of the reviews customers have written; 0 of 0 when there are none (the columns in flavours are 0 since V21). */
    private Function<Flavour, FlavourResponse> rated() {
        var totals = reviews.totals().stream()
                .collect(Collectors.toMap(ReviewRepository.Totals::flavourId, Function.identity()));
        return f -> {
            FlavourResponse base = FlavourResponse.of(f);
            var extra = totals.get(f.getId());
            if (extra == null) {
                return base;
            }
            long count = base.reviews() + extra.count();
            BigDecimal stars = base.rating().multiply(BigDecimal.valueOf(base.reviews())).add(BigDecimal.valueOf(extra.stars()));
            return base.withRating(stars.divide(BigDecimal.valueOf(count), 1, RoundingMode.HALF_UP), (int) count);
        };
    }

    @Transactional
    public void reset(UUID actor) {
        flavours.findAll().forEach(Flavour::reset);
        activity.log(actor, ActivityKind.MENU, "Menu reset to defaults");
    }
}
