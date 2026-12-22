package com.artisanmarket.dashboard.dto;

import java.math.BigDecimal;

public record ArtisanDashboardMetrics(
        long totalProducts,
        long inStockProducts,
        long totalOrders,
        long pendingOrders,
        long fulfilledOrders,
        BigDecimal totalRevenue
) {
}
