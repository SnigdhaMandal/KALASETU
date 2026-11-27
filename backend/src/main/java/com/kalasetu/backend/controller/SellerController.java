package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.FeaturedSellerResponse;
import com.kalasetu.backend.service.UserService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/sellers")
public class SellerController {

    private final UserService userService;

    public SellerController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/featured")
    public List<FeaturedSellerResponse> getFeaturedSellers() {
        return userService.getFeaturedSellers();
    }
}
