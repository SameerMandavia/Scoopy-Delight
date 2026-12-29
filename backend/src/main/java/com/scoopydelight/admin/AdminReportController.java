package com.scoopydelight.admin;

import com.scoopydelight.common.ApiException;
import com.scoopydelight.common.Filters;
import com.scoopydelight.common.PageResponse;
import com.scoopydelight.common.Zones;
import com.scoopydelight.config.AppProperties;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
class AdminReportController {
    record Overview(List<ReportRepository.Point> points, Map<String, Long> statusCounts,
            List<ReportRepository.TopFlavour> topFlavours, Instant firstOrderAt, boolean hasSamples, boolean samplesAllowed, long customers,
            ReportRepository.Savings savings, List<ReportRepository.LowStock> lowStock) {
    }

    private static final Instant LATEST = Instant.parse("2100-01-01T00:00:00Z"); // Postgres cannot store every date Java can
    private static final int FEW = 10; // same as LOW_STOCK in the frontend

    private final ReportRepository reports;
    private final AppProperties props;

    AdminReportController(ReportRepository reports, AppProperties props) {
        this.props = props;
        this.reports = reports;
    }

    @GetMapping("/reports/overview")
    Overview overview(@RequestParam(required = false) Instant from,
            @RequestParam(defaultValue = "day") String unit, @RequestParam(defaultValue = "Asia/Kolkata") String zone) {
        if (!unit.equals("hour") && !unit.equals("day")) {
            throw ApiException.badRequest("unit must be hour or day.");
        }
        Zones.named(zone); // refuses names that Java and Postgres read differently
        if (from != null && from.isAfter(LATEST)) {
            throw ApiException.badRequest("That date is too far away.");
        }
        Instant since = from == null || from.isBefore(Instant.EPOCH) ? Instant.EPOCH : from;
        return new Overview(reports.revenue(since, unit, zone), reports.statusCounts(since), reports.topFlavours(since),
                reports.firstOrderAt(), reports.hasSamples(), props.onLocalhost(), reports.customerCount(),
                reports.savings(since), reports.lowStock(FEW, Instant.now().minus(7, ChronoUnit.DAYS)));
    }

    @GetMapping("/customers")
    PageResponse<ReportRepository.Customer> customers(@RequestParam(required = false) String q, Pageable requested) {
        Pageable page = PageResponse.unsorted(requested);
        return new PageResponse<>(reports.customers(Filters.like(q), page.getPageSize(), page.getOffset()), page.getPageNumber(),
                page.getPageSize(), reports.userCount(Filters.like(q)));
    }
}
