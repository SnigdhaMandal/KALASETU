package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.AuctionRequest;
import com.kalasetu.backend.dto.AuctionResponse;
import com.kalasetu.backend.entity.*;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.repository.AuctionRepository;
import com.kalasetu.backend.repository.BidRepository;
import com.kalasetu.backend.repository.ProductRepository;
import com.kalasetu.backend.repository.SellerProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class AuctionService {

    private final AuctionRepository auctionRepository;
    private final ProductRepository productRepository;
    private final BidRepository bidRepository;
    private final SellerProfileRepository sellerProfileRepository;

    public AuctionService(
            AuctionRepository auctionRepository,
            ProductRepository productRepository,
            BidRepository bidRepository,
            SellerProfileRepository sellerProfileRepository) {
        this.auctionRepository = auctionRepository;
        this.productRepository = productRepository;
        this.bidRepository = bidRepository;
        this.sellerProfileRepository = sellerProfileRepository;
    }

    @Transactional
    public AuctionResponse createAuction(AuctionRequest request, Long authenticatedUserId) {
        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (authenticatedUserId != null && !product.getSeller().getId().equals(authenticatedUserId)) {
            throw new ForbiddenException("You can only create auctions for your own products");
        }

        BigDecimal startingPrice = request.getStartingPrice();
        if (startingPrice == null || startingPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Starting price must be greater than zero");
        }

        BigDecimal minimumIncrement = request.getMinimumIncrement() != null
                ? request.getMinimumIncrement()
                : BigDecimal.ONE;
        if (minimumIncrement.compareTo(BigDecimal.ONE) < 0) {
            throw new BadRequestException("Minimum bid increment must be at least ₹1");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startTime = request.getStartTime();
        LocalDateTime endTime = request.getEndTime();

        if (startTime == null || endTime == null || !endTime.isAfter(startTime)) {
            throw new BadRequestException("End time must be after start time");
        }
        if (!endTime.isAfter(now)) {
            throw new BadRequestException("End time must be in the future");
        }

        boolean alreadyScheduled = auctionRepository.existsByProductIdAndStatusIn(
                product.getId(),
                List.of(AuctionStatus.UPCOMING, AuctionStatus.ACTIVE));
        if (alreadyScheduled) {
            throw new ConflictException("This product already has an upcoming or active auction");
        }

        Auction auction = new Auction();
        auction.setProduct(product);
        auction.setStartingPrice(startingPrice);
        auction.setCurrentHighestBid(null);
        auction.setMinimumIncrement(minimumIncrement);
        auction.setStartTime(startTime);
        auction.setEndTime(endTime);
        auction.setStatus(startTime.isAfter(now) ? AuctionStatus.UPCOMING : AuctionStatus.ACTIVE);

        Auction savedAuction = auctionRepository.save(auction);
        return toResponse(savedAuction);
    }

    @Transactional
    public AuctionResponse cancelAuction(Long auctionId, Long sellerId) {
        syncAuctionStatuses();
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found"));

        if (!auction.getProduct().getSeller().getId().equals(sellerId)) {
            throw new ForbiddenException("You can only cancel your own auctions");
        }

        if (auction.getStatus() == AuctionStatus.ENDED || auction.getStatus() == AuctionStatus.CANCELLED) {
            throw new BadRequestException("Completed or already cancelled auctions cannot be cancelled");
        }

        if (bidRepository.countByAuctionId(auctionId) > 0) {
            throw new ConflictException("Auctions that already have bids cannot be cancelled");
        }

        auction.setStatus(AuctionStatus.CANCELLED);
        Auction saved = auctionRepository.save(auction);
        return toResponse(saved);
    }

    @Transactional
    public List<AuctionResponse> getAllAuctions(
            AuctionStatus status,
            Long categoryId,
            String query,
            String sort) {
        syncAuctionStatuses();
        List<Auction> baseList = status == null
                ? auctionRepository.findAllByOrderByCreatedAtDesc()
                : auctionRepository.findByStatusOrderByEndTimeAsc(status);

        String normalizedQuery = query != null ? query.trim().toLowerCase(Locale.ROOT) : "";

        List<AuctionResponse> filtered = baseList.stream()
                .filter(a -> categoryId == null || a.getProduct().getCategory().getId().equals(categoryId))
                .map(this::toResponse)
                .filter(dto -> normalizedQuery.isEmpty() || matchesQuery(dto, normalizedQuery))
                .toList();

        return sortAuctions(filtered, sort);
    }

    @Transactional
    public AuctionResponse getAuctionById(Long id) {
        syncAuctionStatuses();
        Auction auction = auctionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found"));
        return toResponse(auction);
    }

    @Transactional
    public void syncAuctionStatuses() {
        LocalDateTime now = LocalDateTime.now();

        List<Auction> toActivate = auctionRepository
                .findByStatusAndStartTimeLessThanEqual(AuctionStatus.UPCOMING, now);
        for (Auction auction : toActivate) {
            if (auction.getEndTime().isAfter(now)) {
                auction.setStatus(AuctionStatus.ACTIVE);
            }
        }
        if (!toActivate.isEmpty()) {
            auctionRepository.saveAll(toActivate);
        }

        List<Auction> toEnd = auctionRepository.findByStatusInAndEndTimeLessThanEqual(
                List.of(AuctionStatus.UPCOMING, AuctionStatus.ACTIVE),
                now);
        for (Auction auction : toEnd) {
            finalizeAuction(auction);
        }
        if (!toEnd.isEmpty()) {
            auctionRepository.saveAll(toEnd);
        }
    }

    @Transactional
    public void finalizeAuction(Auction auction) {
        auction.setStatus(AuctionStatus.ENDED);
        bidRepository.findTopByAuctionIdOrderByAmountDescBidTimeAsc(auction.getId())
                .map(Bid::getBidder)
                .ifPresent(auction::setWinner);
    }

    public AuctionResponse toResponse(Auction auction) {
        Product product = auction.getProduct();
        long bidCount = bidRepository.countByAuctionId(auction.getId());
        SellerProfile sellerProfile = sellerProfileRepository.findByUserId(product.getSeller().getId())
                .orElse(null);

        String shopName = sellerProfile != null ? sellerProfile.getShopName() : product.getSeller().getName();
        String sellerDescription = sellerProfile != null ? sellerProfile.getDescription() : null;

        return new AuctionResponse(
                auction.getId(),
                product.getId(),
                product.getTitle(),
                product.getDescription(),
                product.getImageUrl(),
                List.copyOf(product.getGalleryUrls()),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getSeller().getId(),
                product.getSeller().getName(),
                shopName,
                sellerDescription,
                auction.getStartingPrice(),
                auction.getCurrentHighestBid(),
                auction.getMinimumIncrement(),
                auction.getStartTime(),
                auction.getEndTime(),
                auction.getStatus(),
                auction.getWinner() != null ? auction.getWinner().getId() : null,
                auction.getWinner() != null ? auction.getWinner().getName() : null,
                bidCount);
    }

    private boolean matchesQuery(AuctionResponse dto, String q) {
        return contains(dto.getProductTitle(), q)
                || contains(dto.getProductDescription(), q)
                || contains(dto.getSellerName(), q)
                || contains(dto.getSellerShopName(), q)
                || contains(dto.getCategoryName(), q);
    }

    private boolean contains(String field, String q) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(q);
    }

    private List<AuctionResponse> sortAuctions(List<AuctionResponse> list, String sort) {
        if (sort == null || sort.isBlank() || "newest".equalsIgnoreCase(sort)) {
            return list;
        }
        Comparator<AuctionResponse> comparator = switch (sort) {
            case "endingSoon" -> Comparator.comparing(AuctionResponse::getEndTime);
            case "highestBid" -> Comparator.comparing(
                    (AuctionResponse a) -> a.getCurrentHighestBid() != null
                            ? a.getCurrentHighestBid()
                            : a.getStartingPrice(),
                    Comparator.reverseOrder());
            case "lowestPrice" -> Comparator.comparing(
                    a -> a.getCurrentHighestBid() != null
                            ? a.getCurrentHighestBid()
                            : a.getStartingPrice());
            case "mostBids" -> Comparator.comparingLong(AuctionResponse::getBidCount).reversed();
            default -> null;
        };
        if (comparator == null) {
            return list;
        }
        return list.stream().sorted(comparator).toList();
    }
}
