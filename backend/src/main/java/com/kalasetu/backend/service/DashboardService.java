package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.*;
import com.kalasetu.backend.entity.Auction;
import com.kalasetu.backend.entity.AuctionStatus;
import com.kalasetu.backend.entity.Bid;
import com.kalasetu.backend.repository.AuctionRepository;
import com.kalasetu.backend.repository.BidRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class DashboardService {

    private final UserService userService;
    private final ProductService productService;
    private final AuctionService auctionService;
    private final SavedProductService savedProductService;
    private final AuctionRepository auctionRepository;
    private final BidRepository bidRepository;

    public DashboardService(
            UserService userService,
            ProductService productService,
            AuctionService auctionService,
            SavedProductService savedProductService,
            AuctionRepository auctionRepository,
            BidRepository bidRepository) {
        this.userService = userService;
        this.productService = productService;
        this.auctionService = auctionService;
        this.savedProductService = savedProductService;
        this.auctionRepository = auctionRepository;
        this.bidRepository = bidRepository;
    }

    @Transactional
    public BuyerDashboardResponse getBuyerDashboard(Long buyerId) {
        auctionService.syncAuctionStatuses();
        UserResponse profile = userService.getProfile(buyerId);
        List<Bid> myBids = bidRepository.findByBidderIdOrderByBidTimeDesc(buyerId);

        Map<Long, Auction> participatedMap = new LinkedHashMap<>();
        List<BuyerBidItemResponse> bidItems = new ArrayList<>();

        for (Bid bid : myBids) {
            Auction auction = bid.getAuction();
            participatedMap.putIfAbsent(auction.getId(), auction);

            String bidStatus = resolveBidStatus(bid, auction, buyerId);
            bidItems.add(new BuyerBidItemResponse(
                    bid.getId(),
                    auction.getId(),
                    auction.getProduct().getTitle(),
                    auction.getProduct().getImageUrl(),
                    bid.getAmount(),
                    auction.getCurrentHighestBid(),
                    auction.getStatus(),
                    bidStatus,
                    bid.getBidTime(),
                    auction.getEndTime()));
        }

        List<AuctionResponse> participatingAuctions = participatedMap.values().stream()
                .filter(a -> a.getStatus() == AuctionStatus.ACTIVE || a.getStatus() == AuctionStatus.UPCOMING)
                .map(auctionService::toResponse)
                .toList();

        List<AuctionResponse> wonAuctions = auctionRepository.findByWinnerIdOrderByEndTimeDesc(buyerId)
                .stream()
                .map(auctionService::toResponse)
                .toList();

        List<AuctionResponse> auctionHistory = participatedMap.values().stream()
                .filter(a -> a.getStatus() == AuctionStatus.ENDED || a.getStatus() == AuctionStatus.CANCELLED)
                .map(auctionService::toResponse)
                .toList();

        List<ProductResponse> savedProducts = savedProductService.getSavedProducts(buyerId);

        return new BuyerDashboardResponse(
                profile,
                participatingAuctions,
                bidItems,
                wonAuctions,
                auctionHistory,
                savedProducts);
    }

    @Transactional
    public SellerDashboardResponse getSellerDashboard(Long sellerId) {
        auctionService.syncAuctionStatuses();
        UserResponse profile = userService.getProfile(sellerId);
        List<ProductResponse> products = productService.getProductsBySeller(sellerId);
        List<AuctionResponse> auctions = auctionRepository.findByProductSellerIdOrderByCreatedAtDesc(sellerId)
                .stream()
                .map(auctionService::toResponse)
                .toList();

        long active = auctions.stream().filter(a -> a.getStatus() == AuctionStatus.ACTIVE).count();
        long upcoming = auctions.stream().filter(a -> a.getStatus() == AuctionStatus.UPCOMING).count();
        long completed = auctions.stream().filter(a -> a.getStatus() == AuctionStatus.ENDED).count();
        long totalBids = bidRepository.countByAuctionProductSellerId(sellerId);

        return new SellerDashboardResponse(
                profile,
                products.size(),
                active,
                upcoming,
                completed,
                totalBids,
                products,
                auctions);
    }

    private String resolveBidStatus(Bid bid, Auction auction, Long buyerId) {
        if (auction.getStatus() == AuctionStatus.CANCELLED) {
            return "CANCELLED";
        }
        boolean isHighestAmount = auction.getCurrentHighestBid() != null
                && bid.getAmount().compareTo(auction.getCurrentHighestBid()) == 0;
        if (auction.getStatus() == AuctionStatus.ENDED) {
            if (auction.getWinner() != null && auction.getWinner().getId().equals(buyerId) && isHighestAmount) {
                return "WON";
            }
            return "LOST";
        }
        return isHighestAmount ? "WINNING" : "OUTBID";
    }
}
