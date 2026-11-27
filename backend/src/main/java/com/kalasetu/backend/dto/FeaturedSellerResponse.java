package com.kalasetu.backend.dto;

public record FeaturedSellerResponse(
        Long sellerId,
        String artisanName,
        String shopName,
        String description,
        long productCount
) {
}
