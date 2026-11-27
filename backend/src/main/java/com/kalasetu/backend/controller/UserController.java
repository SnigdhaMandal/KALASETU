package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.AuthResponse;
import com.kalasetu.backend.dto.LoginRequest;
import com.kalasetu.backend.dto.UserRegistrationRequest;
import com.kalasetu.backend.dto.UserResponse;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.security.JwtService;
import com.kalasetu.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerUser(
            @Valid @RequestBody UserRegistrationRequest request) {

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(request.getPassword());

        User saved = userService.registerUser(user, request.getRole());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(new UserResponse(saved.getId(), saved.getName(), saved.getEmail(), saved.getRole()));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> loginUser(
            @Valid @RequestBody LoginRequest request) {

        User user = userService.loginUser(
                request.getEmail(),
                request.getPassword());

        String token = jwtService.generateToken(user);
        AuthResponse response = new AuthResponse(
                token,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return ResponseEntity.ok(
                new UserResponse(authUser.id(), authUser.name(), authUser.email(), authUser.role()));
    }
}
