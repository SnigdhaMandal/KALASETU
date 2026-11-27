package com.kalasetu.backend.dto;

import com.kalasetu.backend.entity.AuctionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BuyerBidItemResponse(
        Long bidId,
        Long auctionId,
        String productTitle,
        String productImageUrl,
        BigDecimal myBidAmount,
        BigDecimal currentHighestBid,
        AuctionStatus auctionStatus,
        String bidStatus,
        LocalDateTime bidTime,
        LocalDateTime auctionEndTime
) {
}
