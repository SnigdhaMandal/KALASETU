package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.FeaturedSellerResponse;
import com.kalasetu.backend.dto.ProfileUpdateRequest;
import com.kalasetu.backend.dto.UserRegistrationRequest;
import com.kalasetu.backend.dto.UserResponse;
import com.kalasetu.backend.entity.Role;
import com.kalasetu.backend.entity.SellerProfile;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.exception.UnauthorizedException;
import com.kalasetu.backend.repository.ProductRepository;
import com.kalasetu.backend.repository.SellerProfileRepository;
import com.kalasetu.backend.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class UserService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final SellerProfileRepository sellerProfileRepository;
    private final ProductRepository productRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(
            UserRepository userRepository,
            SellerProfileRepository sellerProfileRepository,
            ProductRepository productRepository) {
        this.userRepository = userRepository;
        this.sellerProfileRepository = sellerProfileRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public UserResponse registerUser(UserRegistrationRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ConflictException("Email already registered!");
        }

        Role safeRole = (request.getRole() == Role.SELLER) ? Role.SELLER : Role.BUYER;
        if (safeRole == Role.SELLER) {
            if (request.getShopName() == null || request.getShopName().isBlank()) {
                throw new BadRequestException("Shop or artisan studio name is required for seller accounts");
            }
            if (request.getShopDescription() == null || request.getShopDescription().isBlank()) {
                throw new BadRequestException("A short artisan/shop description is required for seller accounts");
            }
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(safeRole);
        User savedUser = userRepository.save(user);

        SellerProfile sellerProfile = null;
        if (safeRole == Role.SELLER) {
            sellerProfile = new SellerProfile();
            sellerProfile.setUser(savedUser);
            sellerProfile.setShopName(request.getShopName().trim());
            sellerProfile.setDescription(request.getShopDescription().trim());
            sellerProfile = sellerProfileRepository.save(sellerProfile);
        }

        return toUserResponse(savedUser, sellerProfile);
    }

    @Transactional(readOnly = true)
    public User loginUser(String email, String rawPassword) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        return user;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        SellerProfile sellerProfile = sellerProfileRepository.findByUserId(userId).orElse(null);
        return toUserResponse(user, sellerProfile);
    }

    @Transactional
    public UserResponse updateProfile(Long userId, ProfileUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        user.setName(request.getName().trim());
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        User savedUser = userRepository.save(user);

        SellerProfile sellerProfile = sellerProfileRepository.findByUserId(userId).orElse(null);
        if (savedUser.getRole() == Role.SELLER) {
            if (request.getShopName() == null || request.getShopName().isBlank()) {
                throw new BadRequestException("Shop name cannot be empty");
            }
            if (request.getShopDescription() == null || request.getShopDescription().isBlank()) {
                throw new BadRequestException("Shop description cannot be empty");
            }
            if (sellerProfile == null) {
                sellerProfile = new SellerProfile();
                sellerProfile.setUser(savedUser);
            }
            sellerProfile.setShopName(request.getShopName().trim());
            sellerProfile.setDescription(request.getShopDescription().trim());
            sellerProfile = sellerProfileRepository.save(sellerProfile);
        }

        return toUserResponse(savedUser, sellerProfile);
    }

    @Transactional
    public String requestPasswordReset(String email) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with that email"));

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        user.setPasswordResetCode(code);
        user.setPasswordResetExpiry(LocalDateTime.now().plusMinutes(15));
        userRepository.save(user);
        return code;
    }

    @Transactional
    public void resetPassword(String email, String resetCode, String newPassword) {
        User user = userRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with that email"));

        if (user.getPasswordResetCode() == null
                || user.getPasswordResetExpiry() == null
                || LocalDateTime.now().isAfter(user.getPasswordResetExpiry())
                || !user.getPasswordResetCode().equals(resetCode.trim())) {
            throw new BadRequestException("Invalid or expired password reset code");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setPasswordResetCode(null);
        user.setPasswordResetExpiry(null);
        userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<FeaturedSellerResponse> getFeaturedSellers() {
        return sellerProfileRepository.findTop6ByOrderByCreatedAtDesc()
                .stream()
                .map(sp -> new FeaturedSellerResponse(
                        sp.getUser().getId(),
                        sp.getUser().getName(),
                        sp.getShopName(),
                        sp.getDescription(),
                        productRepository.countBySellerId(sp.getUser().getId())))
                .toList();
    }

    public UserResponse toUserResponse(User user, SellerProfile sellerProfile) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                sellerProfile != null ? sellerProfile.getShopName() : null,
                sellerProfile != null ? sellerProfile.getDescription() : null,
                user.getCreatedAt());
    }
}
