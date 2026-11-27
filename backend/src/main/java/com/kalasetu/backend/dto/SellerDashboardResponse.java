package com.kalasetu.backend.dto;

import java.util.List;

public record SellerDashboardResponse(
        UserResponse profile,
        long totalProducts,
        long activeAuctions,
        long upcomingAuctions,
        long completedAuctions,
        long totalBidsReceived,
        List<ProductResponse> products,
        List<AuctionResponse> auctions
) {
}
