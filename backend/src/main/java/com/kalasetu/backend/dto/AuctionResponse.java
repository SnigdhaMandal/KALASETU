package com.kalasetu.backend.dto;

import com.kalasetu.backend.entity.AuctionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AuctionResponse {

    private Long id;
    private Long productId;
    private String productTitle;
    private String productDescription;
    private String productImageUrl;
    private Long categoryId;
    private String categoryName;
    private Long sellerId;
    private String sellerName;
    private BigDecimal startingPrice;
    private BigDecimal currentHighestBid;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private AuctionStatus status;
    private Long winnerId;
    private String winnerName;
    private long bidCount;

    public AuctionResponse() {
    }

    public AuctionResponse(
            Long id,
            Long productId,
            String productTitle,
            String productDescription,
            String productImageUrl,
            Long categoryId,
            String categoryName,
            Long sellerId,
            String sellerName,
            BigDecimal startingPrice,
            BigDecimal currentHighestBid,
            LocalDateTime startTime,
            LocalDateTime endTime,
            AuctionStatus status,
            Long winnerId,
            String winnerName,
            long bidCount) {
        this.id = id;
        this.productId = productId;
        this.productTitle = productTitle;
        this.productDescription = productDescription;
        this.productImageUrl = productImageUrl;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.sellerId = sellerId;
        this.sellerName = sellerName;
        this.startingPrice = startingPrice;
        this.currentHighestBid = currentHighestBid;
        this.startTime = startTime;
        this.endTime = endTime;
        this.status = status;
        this.winnerId = winnerId;
        this.winnerName = winnerName;
        this.bidCount = bidCount;
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductTitle() {
        return productTitle;
    }

    public String getProductDescription() {
        return productDescription;
    }

    public String getProductImageUrl() {
        return productImageUrl;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public Long getSellerId() {
        return sellerId;
    }

    public String getSellerName() {
        return sellerName;
    }

    public BigDecimal getStartingPrice() {
        return startingPrice;
    }

    public BigDecimal getCurrentHighestBid() {
        return currentHighestBid;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public LocalDateTime getEndTime() {
        return endTime;
    }

    public AuctionStatus getStatus() {
        return status;
    }

    public Long getWinnerId() {
        return winnerId;
    }

    public String getWinnerName() {
        return winnerName;
    }

    public long getBidCount() {
        return bidCount;
    }
}
