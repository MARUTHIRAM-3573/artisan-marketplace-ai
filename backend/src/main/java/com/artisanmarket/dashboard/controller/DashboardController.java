package com.artisanmarket.dashboard.controller;

import com.artisanmarket.common.response.ApiResponse;
import com.artisanmarket.common.security.UserPrincipal;
import com.artisanmarket.dashboard.dto.DashboardSummaryResponse;
import com.artisanmarket.dashboard.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/dashboard", "/dashboard"})
@PreAuthorize("hasRole('ARTISAN')")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getSummary(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        DashboardSummaryResponse summary = dashboardService.getArtisanDashboardSummary(principal.getId());
        return ResponseEntity.ok(ApiResponse.of(summary));
    }
}
