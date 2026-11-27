package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.AuctionRequest;
import com.kalasetu.backend.dto.AuctionResponse;
import com.kalasetu.backend.entity.Auction;
import com.kalasetu.backend.entity.AuctionStatus;
import com.kalasetu.backend.entity.Bid;
import com.kalasetu.backend.entity.Product;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.repository.AuctionRepository;
import com.kalasetu.backend.repository.BidRepository;
import com.kalasetu.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuctionService {

    private final AuctionRepository auctionRepository;
    private final ProductRepository productRepository;
    private final BidRepository bidRepository;

    public AuctionService(
            AuctionRepository auctionRepository,
            ProductRepository productRepository,
            BidRepository bidRepository) {
        this.auctionRepository = auctionRepository;
        this.productRepository = productRepository;
        this.bidRepository = bidRepository;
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
        auction.setStartTime(startTime);
        auction.setEndTime(endTime);
        auction.setStatus(startTime.isAfter(now) ? AuctionStatus.UPCOMING : AuctionStatus.ACTIVE);

        Auction savedAuction = auctionRepository.save(auction);
        return toResponse(savedAuction);
    }

    @Transactional
    public List<AuctionResponse> getAllAuctions(AuctionStatus status) {
        syncAuctionStatuses();
        List<Auction> auctions = status == null
                ? auctionRepository.findAllByOrderByCreatedAtDesc()
                : auctionRepository.findByStatusOrderByEndTimeAsc(status);
        return auctions.stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AuctionResponse getAuctionById(Long id) {
        syncAuctionStatuses();
        Auction auction = auctionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found"));
        return toResponse(auction);
    }

    /**
     * Transitions UPCOMING auctions to ACTIVE once startTime is reached,
     * and transitions ACTIVE/UPCOMING auctions to ENDED once endTime is reached.
     */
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

    private AuctionResponse toResponse(Auction auction) {
        Product product = auction.getProduct();
        long bidCount = bidRepository.countByAuctionId(auction.getId());
        return new AuctionResponse(
                auction.getId(),
                product.getId(),
                product.getTitle(),
                product.getDescription(),
                product.getImageUrl(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getSeller().getId(),
                product.getSeller().getName(),
                auction.getStartingPrice(),
                auction.getCurrentHighestBid(),
                auction.getStartTime(),
                auction.getEndTime(),
                auction.getStatus(),
                auction.getWinner() != null ? auction.getWinner().getId() : null,
                auction.getWinner() != null ? auction.getWinner().getName() : null,
                bidCount);
    }
}
