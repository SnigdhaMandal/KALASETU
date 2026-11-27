package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.*;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.repository.UserRepository;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.security.JwtService;
import com.kalasetu.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public UserController(UserService userService, UserRepository userRepository, JwtService jwtService) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> registerUser(@Valid @RequestBody UserRegistrationRequest request) {
        UserResponse profile = userService.registerUser(request);
        User user = userRepository.findById(profile.getId()).orElseThrow();
        String token = jwtService.generateToken(user);

        AuthResponse response = new AuthResponse(
                token,
                profile.getId(),
                profile.getName(),
                profile.getEmail(),
                profile.getPhone(),
                profile.getRole(),
                profile.getShopName(),
                profile.getShopDescription());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> loginUser(@Valid @RequestBody LoginRequest request) {
        User user = userService.loginUser(request.getEmail(), request.getPassword());
        UserResponse profile = userService.getProfile(user.getId());
        String token = jwtService.generateToken(user);

        AuthResponse response = new AuthResponse(
                token,
                profile.getId(),
                profile.getName(),
                profile.getEmail(),
                profile.getPhone(),
                profile.getRole(),
                profile.getShopName(),
                profile.getShopDescription());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return ResponseEntity.ok(userService.getProfile(authUser.id()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateCurrentUser(
            @Valid @RequestBody ProfileUpdateRequest request,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return ResponseEntity.ok(userService.updateProfile(authUser.id(), request));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        String code = userService.requestPasswordReset(request.getEmail());
        return ResponseEntity.ok(Map.of(
                "message", "A 6-digit password reset code has been generated (valid for 15 minutes).",
                "resetCode", code));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        userService.resetPassword(request.getEmail(), request.getResetCode(), request.getNewPassword());
        return ResponseEntity.ok(Map.of("message", "Password updated successfully. You can now log in."));
    }
}
