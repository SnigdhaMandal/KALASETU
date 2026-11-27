package com.kalasetu.backend.controller;

import com.kalasetu.backend.dto.BidRequest;
import com.kalasetu.backend.dto.BidResponse;
import com.kalasetu.backend.security.AuthenticatedUser;
import com.kalasetu.backend.service.BidService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bids")
public class BidController {

    private final BidService bidService;

    public BidController(BidService bidService) {
        this.bidService = bidService;
    }

    @PostMapping
    public ResponseEntity<BidResponse> placeBid(
            @Valid @RequestBody BidRequest request,
            @RequestAttribute(AuthenticatedUser.REQUEST_ATTRIBUTE) AuthenticatedUser authUser) {
        BidResponse response = bidService.placeBid(
                request.getAuctionId(),
                authUser.id(),
                request.getAmount());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
