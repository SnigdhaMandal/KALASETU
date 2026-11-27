package com.kalasetu.backend.dto;

import java.time.LocalDateTime;

public class ProductResponse {

    private Long id;
    private String title;
    private String description;
    private String imageUrl;
    private Long sellerId;
    private String sellerName;
    private Long categoryId;
    private String categoryName;
    private LocalDateTime createdAt;

    public ProductResponse() {
    }

    public ProductResponse(
            Long id,
            String title,
            String description,
            String imageUrl,
            Long sellerId,
            String sellerName,
            Long categoryId,
            String categoryName,
            LocalDateTime createdAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.imageUrl = imageUrl;
        this.sellerId = sellerId;
        this.sellerName = sellerName;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public Long getSellerId() {
        return sellerId;
    }

    public String getSellerName() {
        return sellerName;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
