package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.AuctionRequest;
import com.kalasetu.backend.dto.AuctionResponse;
import com.kalasetu.backend.dto.BidResponse;
import com.kalasetu.backend.entity.AuctionStatus;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.service.AuctionService;
import com.kalasetu.backend.service.BidService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auctions")
public class AuctionController {

    private final AuctionService auctionService;
    private final BidService bidService;

    public AuctionController(AuctionService auctionService, BidService bidService) {
        this.auctionService = auctionService;
        this.bidService = bidService;
    }

    @PostMapping
    public ResponseEntity<AuctionResponse> createAuction(
            @Valid @RequestBody AuctionRequest request,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        AuctionResponse response = auctionService.createAuction(request, authUser.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<AuctionResponse> cancelAuction(
            @PathVariable Long id,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        return ResponseEntity.ok(auctionService.cancelAuction(id, authUser.id()));
    }

    @GetMapping
    public List<AuctionResponse> getAllAuctions(
            @RequestParam(required = false) AuctionStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String sort) {
        return auctionService.getAllAuctions(status, categoryId, query, sort);
    }

    @GetMapping("/{id}")
    public AuctionResponse getAuctionById(@PathVariable Long id) {
        return auctionService.getAuctionById(id);
    }

    @GetMapping("/{id}/bids")
    public List<BidResponse> getAuctionBids(@PathVariable Long id) {
        return bidService.getBidsForAuction(id);
    }
}
