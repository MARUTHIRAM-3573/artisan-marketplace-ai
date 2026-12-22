package com.artisanmarket.dashboard.dto;

import com.artisanmarket.orders.dto.OrderResponse;
import com.artisanmarket.products.dto.ProductResponse;

import java.util.List;

public record DashboardSummaryResponse(
        ArtisanDashboardMetrics metrics,
        List<OrderResponse> recentOrders,
        List<ProductResponse> products
) {
}
