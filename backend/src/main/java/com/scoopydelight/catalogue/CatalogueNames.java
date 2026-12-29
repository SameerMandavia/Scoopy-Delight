package com.scoopydelight.catalogue;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/** Flavours and categories by name, for texts and checks outside the menu. */
@Service
public class CatalogueNames {
    private final FlavourRepository flavours;

    CatalogueNames(FlavourRepository flavours) {
        this.flavours = flavours;
    }

    /** In the given order; an unknown id stays as it is. */
    public List<String> of(Collection<String> ids) {
        var names = flavours.findAllById(ids).stream().collect(Collectors.toMap(Flavour::getId, Flavour::getName));
        return ids.stream().map(id -> names.getOrDefault(id, id)).toList();
    }

    public boolean allFlavours(Collection<String> ids) {
        return flavours.findAllById(ids).size() == Set.copyOf(ids).size();
    }

    public Set<String> categories() {
        return flavours.findAll().stream().map(Flavour::getCategory).collect(Collectors.toCollection(TreeSet::new));
    }
}
