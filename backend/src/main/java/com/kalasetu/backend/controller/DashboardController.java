package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.BuyerDashboardResponse;
import com.kalasetu.backend.dto.SellerDashboardResponse;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/buyer")
    public BuyerDashboardResponse getBuyerDashboard(
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return dashboardService.getBuyerDashboard(authUser.id());
    }

    @GetMapping("/seller")
    public SellerDashboardResponse getSellerDashboard(
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return dashboardService.getSellerDashboard(authUser.id());
    }
}
