package com.kalasetu.backend.dto;

import com.kalasetu.backend.entity.Role;

public class AuthResponse {

    private String token;
    private Long id;
    private String name;
    private String email;
    private String phone;
    private Role role;
    private String shopName;
    private String shopDescription;

    public AuthResponse(
            String token,
            Long id,
            String name,
            String email,
            String phone,
            Role role,
            String shopName,
            String shopDescription) {
        this.token = token;
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.shopName = shopName;
        this.shopDescription = shopDescription;
    }

    public String getToken() {
        return token;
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
}
