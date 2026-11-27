package com.kalasetu.backend.security;

import com.kalasetu.backend.entity.Role;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.UnauthorizedException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    @Test
    void generateAndValidateToken_roundTripsUserClaims() {
        JwtService jwtService = new JwtService("test-secret-key-for-kalasetu", 3600);
        User user = new User();
        user.setId(42L);
        user.setName("Meera Devi");
        user.setEmail("meera@kalasetu.in");
        user.setRole(Role.SELLER);

        String token = jwtService.generateToken(user);
        AuthenticatedUser parsed = jwtService.parseAndValidate(token);

        assertEquals(42L, parsed.id());
        assertEquals("Meera Devi", parsed.name());
        assertEquals("meera@kalasetu.in", parsed.email());
        assertEquals(Role.SELLER, parsed.role());
    }

    @Test
    void parseAndValidate_rejectsTamperedToken() {
        JwtService jwtService = new JwtService("test-secret-key-for-kalasetu", 3600);
        User user = new User();
        user.setId(1L);
        user.setName("Aarav");
        user.setEmail("aarav@kalasetu.in");
        user.setRole(Role.BUYER);

        String token = jwtService.generateToken(user);
        String tampered = token.substring(0, token.length() - 2) + "xx";

        assertThrows(UnauthorizedException.class, () -> jwtService.parseAndValidate(tampered));
    }

    @Test
    void parseAndValidate_rejectsExpiredToken() {
        JwtService jwtService = new JwtService("test-secret-key-for-kalasetu", -10);
        User user = new User();
        user.setId(1L);
        user.setName("Aarav");
        user.setEmail("aarav@kalasetu.in");
        user.setRole(Role.BUYER);

        String token = jwtService.generateToken(user);

        assertThrows(UnauthorizedException.class, () -> jwtService.parseAndValidate(token));
    }
}
