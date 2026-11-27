package com.kalasetu.backend.dto;

import java.util.List;

public record BuyerDashboardResponse(
        UserResponse profile,
        List<AuctionResponse> participatingAuctions,
        List<BuyerBidItemResponse> bidsPlaced,
        List<AuctionResponse> wonAuctions,
        List<AuctionResponse> auctionHistory,
        List<ProductResponse> savedProducts
) {
}
