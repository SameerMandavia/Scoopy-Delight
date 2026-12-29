package com.scoopydelight.catalogue;

import com.scoopydelight.activity.ActivityKind;
import com.scoopydelight.activity.ActivityService;
import com.scoopydelight.catalogue.FlavourDtos.FlavourForm;
import com.scoopydelight.catalogue.FlavourDtos.FlavourResponse;
import com.scoopydelight.catalogue.FlavourDtos.FlavourUpdate;
import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.order.Pricing;
import com.scoopydelight.review.ReviewRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FlavourService {
    private final FlavourRepository flavours;
    private final FlavourPhotos photos;
    private final ActivityService activity;
    private final ReviewRepository reviews;

    FlavourService(FlavourRepository flavours, FlavourPhotos photos, ActivityService activity, ReviewRepository reviews) {
        this.photos = photos;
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
        if (change.hidden() != null && change.hidden() != f.isHidden()) {
            f.changeHidden(change.hidden());
            activity.log(actor, ActivityKind.MENU, f.getName() + (change.hidden() ? " on the menu → taken off the menu" : " off the menu → back on the menu"));
        }
        return rated().apply(f);
    }

    @Transactional
    public FlavourResponse add(FlavourForm form, UUID actor) {
        form.check();
        if (form.price() == null || form.stock() == null) {
            throw ApiException.badRequest("Price and stock are needed for a new flavour.");
        }
        Flavour f = save(new Flavour(newId(form.name()), form.price(), form.stock(), flavours.lastPlace() + 1), form);
        activity.log(actor, ActivityKind.MENU, "Added the flavour " + f.getName() + " for ₹" + f.getPrice());
        return rated().apply(f);
    }

    @Transactional
    public FlavourResponse edit(String id, FlavourForm form, UUID actor) {
        form.check();
        Flavour f = flavours.lock(id).orElseThrow(() -> ApiException.notFound("No such flavour."));
        FlavourResponse old = FlavourResponse.of(f);
        save(f, form);
        changes(old, FlavourResponse.of(f)).forEach(line -> activity.log(actor, ActivityKind.MENU, old.name() + " " + line));
        return rated().apply(f);
    }

    private Flavour save(Flavour f, FlavourForm form) {
        var taken = ApiException.conflict("There is already a flavour named " + form.name() + ".");
        if (flavours.existsByNameIgnoreCaseAndIdNot(form.name(), f.getId())) {
            throw taken;
        }
        f.describe(form);
        Flavour saved;
        try {
            saved = flavours.saveAndFlush(f); // the photo refers to it. For a new flavour JPA gives back another object
        } catch (DataIntegrityViolationException e) { // two admins at the same moment
            throw taken;
        }
        if (form.photo() != null) {
            saved.changeImage(photos.save(saved.getId(), form.photo()));
        }
        return saved;
    }

    /** "Café Mocha!" -> "cafe-mocha". Part of web addresses and of old orders, so it stays when the name changes. */
    private String newId(String name) {
        String slug = Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        slug = slug.isEmpty() ? "flavour" : slug.substring(0, Math.min(34, slug.length())).replaceAll("-$", "");
        String id = slug;
        for (int n = 2; id.equals(Pricing.CUSTOM_SUNDAE) || flavours.existsById(id); n++) {
            id = slug + "-" + n;
        }
        return id;
    }

    /** One line for each thing that changed; the allergy answers matter most. */
    private static List<String> changes(FlavourResponse a, FlavourResponse b) {
        var lines = new ArrayList<String>();
        add(lines, "name", a.name(), b.name());
        add(lines, "vegan", yes(a.vegan()), yes(b.vegan()));
        add(lines, "eggless", yes(a.eggless()), yes(b.eggless()));
        add(lines, "nut-free", yes(a.nutFree()), yes(b.nutFree()));
        add(lines, "category", a.category(), b.category());
        add(lines, "bestseller", yes(a.bestseller()), yes(b.bestseller()));
        add(lines, "colour", a.color(), b.color());
        String other = String.join(" and ", java.util.stream.Stream.of(
                a.description().equals(b.description()) ? null : "description",
                a.nameHi().equals(b.nameHi()) && a.descriptionHi().equals(b.descriptionHi()) ? null : "Hindi text",
                a.image().equals(b.image()) ? null : "photo").filter(java.util.Objects::nonNull).toList());
        if (!other.isEmpty()) {
            lines.add("has a new " + other);
        }
        return lines;
    }

    private static void add(List<String> lines, String what, String old, String next) {
        if (!old.equals(next)) {
            lines.add(what + " " + old + " → " + next);
        }
    }

    private static String yes(boolean value) {
        return value ? "yes" : "no";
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
