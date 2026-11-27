package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.BidResponse;
import com.kalasetu.backend.entity.Auction;
import com.kalasetu.backend.entity.AuctionStatus;
import com.kalasetu.backend.entity.Bid;
import com.kalasetu.backend.entity.User;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.exception.ResourceNotFoundException;
import com.kalasetu.backend.repository.AuctionRepository;
import com.kalasetu.backend.repository.BidRepository;
import com.kalasetu.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class BidService {

    private final BidRepository bidRepository;
    private final AuctionRepository auctionRepository;
    private final UserRepository userRepository;
    private final AuctionService auctionService;

    public BidService(
            BidRepository bidRepository,
            AuctionRepository auctionRepository,
            UserRepository userRepository,
            AuctionService auctionService) {
        this.bidRepository = bidRepository;
        this.auctionRepository = auctionRepository;
        this.userRepository = userRepository;
        this.auctionService = auctionService;
    }

    @Transactional
    public BidResponse placeBid(Long auctionId, Long bidderId, BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Bid amount must be greater than zero");
        }

        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found"));

        LocalDateTime now = LocalDateTime.now();

        // Ensure status reflects the current clock even between scheduler ticks
        if (auction.getStatus() == AuctionStatus.UPCOMING
                && !now.isBefore(auction.getStartTime())
                && now.isBefore(auction.getEndTime())) {
            auction.setStatus(AuctionStatus.ACTIVE);
        } else if ((auction.getStatus() == AuctionStatus.ACTIVE || auction.getStatus() == AuctionStatus.UPCOMING)
                && !now.isBefore(auction.getEndTime())) {
            auctionService.finalizeAuction(auction);
            auctionRepository.save(auction);
            throw new BadRequestException("Auction has already ended");
        }

        if (auction.getStatus() != AuctionStatus.ACTIVE) {
            throw new BadRequestException("Auction is not active");
        }

        if (now.isBefore(auction.getStartTime()) || !now.isBefore(auction.getEndTime())) {
            throw new BadRequestException("Auction is not currently open");
        }

        User bidder = userRepository.findById(bidderId)
                .orElseThrow(() -> new ResourceNotFoundException("Bidder not found"));

        if (auction.getProduct().getSeller().getId().equals(bidder.getId())) {
            throw new ForbiddenException("You cannot bid on your own product");
        }

        BigDecimal currentHighest = auction.getCurrentHighestBid();
        if (currentHighest == null) {
            if (amount.compareTo(auction.getStartingPrice()) < 0) {
                throw new BadRequestException(
                        "First bid must be at least the starting price of ₹" + auction.getStartingPrice());
            }
        } else if (amount.compareTo(currentHighest) <= 0) {
            throw new BadRequestException(
                    "Your bid must be higher than the current highest bid of ₹" + currentHighest);
        }

        Bid bid = new Bid();
        bid.setAmount(amount);
        bid.setBidder(bidder);
        bid.setAuction(auction);

        Bid savedBid = bidRepository.save(bid);

        auction.setCurrentHighestBid(amount);
        auctionRepository.save(auction);

        return toResponse(savedBid);
    }

    @Transactional(readOnly = true)
    public List<BidResponse> getBidsForAuction(Long auctionId) {
        if (!auctionRepository.existsById(auctionId)) {
            throw new ResourceNotFoundException("Auction not found");
        }
        return bidRepository.findByAuctionIdOrderByBidTimeDesc(auctionId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private BidResponse toResponse(Bid bid) {
        return new BidResponse(
                bid.getId(),
                bid.getAuction().getId(),
                bid.getBidder().getId(),
                bid.getBidder().getName(),
                bid.getAmount(),
                bid.getBidTime());
    }
}
