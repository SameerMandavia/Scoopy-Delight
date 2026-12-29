package com.scoopydelight.catalogue;

import com.scoopydelight.common.ApiException;
import java.util.Collection;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** The only door the order code has into the catalogue. Must run inside the order's transaction. */
@Service
@Transactional(propagation = Propagation.MANDATORY)
public class StockService {
    public record Sellable(String id, String name, String category, int price) {
    }

    private final FlavourRepository flavours;

    StockService(FlavourRepository flavours) {
        this.flavours = flavours;
    }

    public Map<String, Sellable> prices(Collection<String> ids) {
        return flavours.findAllById(ids).stream()
                .collect(Collectors.toMap(Flavour::getId, f -> new Sellable(f.getId(), f.getName(), f.getCategory(), f.getPrice())));
    }

    /** Fails the whole order if any flavour is short. Always in id order, so two orders cannot deadlock. */
    public void take(Map<String, Integer> units, Function<String, String> name) {
        new TreeMap<>(units).forEach((id, n) -> {
            if (flavours.take(id, n) == 0) {
                throw ApiException.conflict("Sorry, we do not have enough " + name.apply(id) + " left. Please update your cart.");
            }
        });
    }

    public void putBack(Map<String, Integer> units) {
        new TreeMap<>(units).forEach(flavours::putBack);
    }
}
