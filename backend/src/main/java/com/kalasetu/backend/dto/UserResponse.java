package com.kalasetu.backend.dto;

import com.kalasetu.backend.entity.Role;

import java.time.LocalDateTime;

public class UserResponse {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private Role role;
    private String shopName;
    private String shopDescription;
    private LocalDateTime createdAt;

    public UserResponse(
            Long id,
            String name,
            String email,
            String phone,
            Role role,
            String shopName,
            String shopDescription,
            LocalDateTime createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.shopName = shopName;
        this.shopDescription = shopDescription;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public Role getRole() {
        return role;
    }

    public String getShopName() {
        return shopName;
    }

    public String getShopDescription() {
        return shopDescription;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
