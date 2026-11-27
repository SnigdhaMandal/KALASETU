package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.ProductResponse;
import com.kalasetu.backend.entity.Product;
import com.kalasetu.backend.entity.SavedProduct;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.repository.ProductRepository;
import com.kalasetu.backend.repository.SavedProductRepository;
import com.kalasetu.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SavedProductService {

    private final SavedProductRepository savedProductRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductService productService;

    public SavedProductService(
            SavedProductRepository savedProductRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            ProductService productService) {
        this.savedProductRepository = savedProductRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.productService = productService;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getSavedProducts(Long buyerId) {
        return savedProductRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId)
                .stream()
                .map(sp -> productService.toResponse(sp.getProduct()))
                .toList();
    }

    @Transactional
    public void saveProduct(Long buyerId, Long productId) {
        if (savedProductRepository.existsByBuyerIdAndProductId(buyerId, productId)) {
            return;
        }
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        savedProductRepository.save(new SavedProduct(buyer, product));
    }

    @Transactional
    public void removeSavedProduct(Long buyerId, Long productId) {
        savedProductRepository.deleteByBuyerIdAndProductId(buyerId, productId);
    }
}
