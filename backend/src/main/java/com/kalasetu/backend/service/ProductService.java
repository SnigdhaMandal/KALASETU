package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.ProductRequest;
import com.kalasetu.backend.dto.ProductResponse;
import com.kalasetu.backend.entity.*;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final SellerProfileRepository sellerProfileRepository;
    private final AuctionRepository auctionRepository;
    private final BidRepository bidRepository;
    private final SavedProductRepository savedProductRepository;

    public ProductService(
            ProductRepository productRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            SellerProfileRepository sellerProfileRepository,
            AuctionRepository auctionRepository,
            BidRepository bidRepository,
            SavedProductRepository savedProductRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.sellerProfileRepository = sellerProfileRepository;
        this.auctionRepository = auctionRepository;
        this.bidRepository = bidRepository;
        this.savedProductRepository = savedProductRepository;
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request, Long sellerId) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Seller not found"));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        Product product = new Product();
        applyProductFields(product, request, category);
        product.setSeller(seller);

        Product savedProduct = productRepository.save(product);
        return toResponse(savedProduct);
    }

    @Transactional
    public ProductResponse updateProduct(Long productId, ProductRequest request, Long sellerId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (!product.getSeller().getId().equals(sellerId)) {
            throw new ForbiddenException("You can only edit your own products");
        }

        if (!isProductEditable(productId)) {
            throw new ConflictException("Products with active auctions or received bids cannot be edited");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        applyProductFields(product, request, category);
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public void deleteProduct(Long productId, Long sellerId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (!product.getSeller().getId().equals(sellerId)) {
            throw new ForbiddenException("You can only delete your own products");
        }

        if (!isProductDeletable(productId)) {
            throw new ConflictException(
                    "Products with live auctions or existing bids cannot be deleted. Cancel eligible auctions first.");
        }

        List<Auction> auctions = auctionRepository.findByProductId(productId);
        for (Auction auction : auctions) {
            bidRepository.deleteByAuctionId(auction.getId());
        }
        if (!auctions.isEmpty()) {
            auctionRepository.deleteAll(auctions);
        }

        savedProductRepository.deleteByProductId(productId);
        productRepository.delete(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProducts() {
        return productRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getProductsBySeller(Long sellerId) {
        return productRepository.findBySellerIdOrderByCreatedAtDesc(sellerId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ProductResponse toResponse(Product product) {
        String shopName = sellerProfileRepository.findByUserId(product.getSeller().getId())
                .map(SellerProfile::getShopName)
                .orElse(product.getSeller().getName());
        boolean hasOpenAuction = auctionRepository.existsByProductIdAndStatusIn(
                product.getId(),
                List.of(AuctionStatus.UPCOMING, AuctionStatus.ACTIVE));
        boolean editable = isProductEditable(product.getId());
        boolean deletable = isProductDeletable(product.getId());

        return new ProductResponse(
                product.getId(),
                product.getTitle(),
                product.getDescription(),
                product.getImageUrl(),
                List.copyOf(product.getGalleryUrls()),
                product.getSeller().getId(),
                product.getSeller().getName(),
                shopName,
                product.getCategory().getId(),
                product.getCategory().getName(),
                editable,
                deletable,
                hasOpenAuction,
                product.getCreatedAt());
    }

    private void applyProductFields(Product product, ProductRequest request, Category category) {
        product.setTitle(request.getTitle().trim());
        product.setDescription(request.getDescription().trim());
        String primaryImage = request.getImageUrl() != null && !request.getImageUrl().isBlank()
                ? request.getImageUrl().trim()
                : null;
        product.setImageUrl(primaryImage);

        List<String> cleanedGallery = request.getGalleryUrls() == null
                ? List.of()
                : request.getGalleryUrls().stream()
                        .filter(Objects::nonNull)
                        .map(String::trim)
                        .filter(url -> !url.isBlank())
                        .distinct()
                        .toList();
        product.setGalleryUrls(cleanedGallery);
        product.setCategory(category);
    }

    private boolean isProductEditable(Long productId) {
        List<Auction> auctions = auctionRepository.findByProductId(productId);
        for (Auction auction : auctions) {
            if (auction.getStatus() == AuctionStatus.ACTIVE) {
                return false;
            }
            if (bidRepository.countByAuctionId(auction.getId()) > 0) {
                return false;
            }
        }
        return true;
    }

    private boolean isProductDeletable(Long productId) {
        List<Auction> auctions = auctionRepository.findByProductId(productId);
        for (Auction auction : auctions) {
            if (auction.getStatus() == AuctionStatus.ACTIVE || auction.getStatus() == AuctionStatus.UPCOMING) {
                return false;
            }
            if (bidRepository.countByAuctionId(auction.getId()) > 0) {
                return false;
            }
        }
        return true;
    }
}
