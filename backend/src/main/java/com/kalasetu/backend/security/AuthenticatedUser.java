package com.kalasetu.backend.security;

import com.kalasetu.backend.entity.Role;

public record AuthenticatedUser(Long id, String email, String name, Role role) {
    public static final String REQUEST_ATTRIBUTE = "KALASETU_AUTH_USER";
}
