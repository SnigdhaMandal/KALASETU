package com.kalasetu.backend.service;

import com.kalasetu.backend.entity.Role;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.UnauthorizedException;
import com.kalasetu.backend.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User registerUser(User user, Role requestedRole) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new ConflictException("Email already registered!");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        // Allow registering as BUYER or SELLER; never allow self-assigning ADMIN
        Role safeRole = (requestedRole == Role.SELLER) ? Role.SELLER : Role.BUYER;
        user.setRole(safeRole);

        return userRepository.save(user);
    }

    public User loginUser(String email, String rawPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new UnauthorizedException("Invalid email or password");
        }

        return user;
    }
}
