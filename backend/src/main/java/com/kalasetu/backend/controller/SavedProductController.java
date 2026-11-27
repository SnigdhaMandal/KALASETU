package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.ProductResponse;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.service.SavedProductService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/saved-products")
public class SavedProductController {

    private final SavedProductService savedProductService;

    public SavedProductController(SavedProductService savedProductService) {
        this.savedProductService = savedProductService;
    }

    @GetMapping
    public List<ProductResponse> getSavedProducts(
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return savedProductService.getSavedProducts(authUser.id());
    }

    @PostMapping("/{productId}")
    public ResponseEntity<Void> saveProduct(
            @PathVariable Long productId,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        savedProductService.saveProduct(authUser.id(), productId);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> removeSavedProduct(
            @PathVariable Long productId,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        savedProductService.removeSavedProduct(authUser.id(), productId);
        return ResponseEntity.noContent().build();
    }
}
