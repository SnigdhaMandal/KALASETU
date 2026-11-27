package com.kalasetu.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ProductResponse {

    private Long id;
    private String title;
    private String description;
    private String imageUrl;
    private List<String> galleryUrls;
    private Long sellerId;
    private String sellerName;
    private String sellerShopName;
    private Long categoryId;
    private String categoryName;
    private boolean canEdit;
    private boolean canDelete;
    private boolean hasOpenAuction;
    private LocalDateTime createdAt;

    public ProductResponse() {
    }

    public ProductResponse(
            Long id,
            String title,
            String description,
            String imageUrl,
            List<String> galleryUrls,
            Long sellerId,
            String sellerName,
            String sellerShopName,
            Long categoryId,
            String categoryName,
            boolean canEdit,
            boolean canDelete,
            boolean hasOpenAuction,
            LocalDateTime createdAt) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.imageUrl = imageUrl;
        this.galleryUrls = galleryUrls;
        this.sellerId = sellerId;
        this.sellerName = sellerName;
        this.sellerShopName = sellerShopName;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.canEdit = canEdit;
        this.canDelete = canDelete;
        this.hasOpenAuction = hasOpenAuction;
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

    public List<String> getGalleryUrls() {
        return galleryUrls;
    }

    public Long getSellerId() {
        return sellerId;
    }

    public String getSellerName() {
        return sellerName;
    }

    public String getSellerShopName() {
        return sellerShopName;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public boolean isCanEdit() {
        return canEdit;
    }

    public boolean isCanDelete() {
        return canDelete;
    }

    public boolean isHasOpenAuction() {
        return hasOpenAuction;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
