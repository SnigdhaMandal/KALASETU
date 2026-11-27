package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.AuctionRequest;
import com.kalasetu.backend.dto.AuctionResponse;
import com.kalasetu.backend.dto.BidResponse;
import com.kalasetu.backend.entity.*;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.repository.AuctionRepository;
import com.kalasetu.backend.repository.BidRepository;
import com.kalasetu.backend.repository.ProductRepository;
import com.kalasetu.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuctionLifecycleAndBidTest {

    @Mock
    private AuctionRepository auctionRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private BidRepository bidRepository;
    @Mock
    private UserRepository userRepository;

    private AuctionService auctionService;
    private BidService bidService;

    private User seller;
    private User buyer;
    private Product product;

    @BeforeEach
    void setUp() {
        auctionService = new AuctionService(auctionRepository, productRepository, bidRepository);
        bidService = new BidService(bidRepository, auctionRepository, userRepository, auctionService);

        seller = new User();
        seller.setId(1L);
        seller.setName("Ritu Sharma");
        seller.setRole(Role.SELLER);

        buyer = new User();
        buyer.setId(2L);
        buyer.setName("Kabir Rao");
        buyer.setRole(Role.BUYER);

        Category category = new Category("Paintings", "Original paintings");
        category.setId(1L);

        product = new Product();
        product.setId(10L);
        product.setTitle("Madhubani Peacock");
        product.setDescription("Hand-painted on handmade paper");
        product.setSeller(seller);
        product.setCategory(category);
    }

    @Test
    void createAuction_immediatelyActiveWhenStartTimeInPast_andNullHighestBid() {
        AuctionRequest request = new AuctionRequest();
        request.setProductId(10L);
        request.setStartingPrice(new BigDecimal("1500.00"));
        request.setStartTime(LocalDateTime.now().minusMinutes(5));
        request.setEndTime(LocalDateTime.now().plusHours(2));

        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(auctionRepository.existsByProductIdAndStatusIn(eq(10L), any())).thenReturn(false);
        when(auctionRepository.save(any(Auction.class))).thenAnswer(inv -> {
            Auction a = inv.getArgument(0);
            a.setId(100L);
            return a;
        });

        AuctionResponse response = auctionService.createAuction(request, 1L);

        assertEquals(AuctionStatus.ACTIVE, response.getStatus());
        assertNull(response.getCurrentHighestBid());
        assertEquals(new BigDecimal("1500.00"), response.getStartingPrice());
    }

    @Test
    void createAuction_rejectsDuplicateActiveAuctionForSameProduct() {
        AuctionRequest request = new AuctionRequest();
        request.setProductId(10L);
        request.setStartingPrice(new BigDecimal("1500.00"));
        request.setStartTime(LocalDateTime.now().plusHours(1));
        request.setEndTime(LocalDateTime.now().plusHours(5));

        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(auctionRepository.existsByProductIdAndStatusIn(eq(10L), any())).thenReturn(true);

        assertThrows(ConflictException.class, () -> auctionService.createAuction(request, 1L));
    }

    @Test
    void placeBid_allowsFirstBidEqualToStartingPrice_andRejectsSelfBid() {
        Auction auction = new Auction();
        auction.setId(100L);
        auction.setProduct(product);
        auction.setStartingPrice(new BigDecimal("1500.00"));
        auction.setCurrentHighestBid(null);
        auction.setStartTime(LocalDateTime.now().minusMinutes(10));
        auction.setEndTime(LocalDateTime.now().plusHours(1));
        auction.setStatus(AuctionStatus.ACTIVE);

        when(auctionRepository.findById(100L)).thenReturn(Optional.of(auction));
        when(userRepository.findById(2L)).thenReturn(Optional.of(buyer));
        when(userRepository.findById(1L)).thenReturn(Optional.of(seller));
        when(bidRepository.save(any(Bid.class))).thenAnswer(inv -> {
            Bid b = inv.getArgument(0);
            b.setId(50L);
            return b;
        });

        BidResponse bid = bidService.placeBid(100L, 2L, new BigDecimal("1500.00"));
        assertEquals(new BigDecimal("1500.00"), bid.getAmount());
        assertEquals(new BigDecimal("1500.00"), auction.getCurrentHighestBid());

        assertThrows(BadRequestException.class,
                () -> bidService.placeBid(100L, 2L, new BigDecimal("1500.00")));
        assertThrows(ForbiddenException.class,
                () -> bidService.placeBid(100L, 1L, new BigDecimal("2000.00")));
    }

    @Test
    void syncAuctionStatuses_transitionsAndAssignsWinner() {
        Auction upcoming = new Auction();
        upcoming.setId(1L);
        upcoming.setStartTime(LocalDateTime.now().minusMinutes(1));
        upcoming.setEndTime(LocalDateTime.now().plusHours(1));
        upcoming.setStatus(AuctionStatus.UPCOMING);

        Auction ending = new Auction();
        ending.setId(2L);
        ending.setStartTime(LocalDateTime.now().minusHours(2));
        ending.setEndTime(LocalDateTime.now().minusMinutes(1));
        ending.setStatus(AuctionStatus.ACTIVE);

        Bid winningBid = new Bid();
        winningBid.setBidder(buyer);
        winningBid.setAmount(new BigDecimal("2500.00"));

        when(auctionRepository.findByStatusAndStartTimeLessThanEqual(eq(AuctionStatus.UPCOMING), any()))
                .thenReturn(List.of(upcoming));
        when(auctionRepository.findByStatusInAndEndTimeLessThanEqual(any(), any()))
                .thenReturn(List.of(ending));
        when(bidRepository.findTopByAuctionIdOrderByAmountDescBidTimeAsc(2L))
                .thenReturn(Optional.of(winningBid));

        auctionService.syncAuctionStatuses();

        assertEquals(AuctionStatus.ACTIVE, upcoming.getStatus());
        assertEquals(AuctionStatus.ENDED, ending.getStatus());
        assertEquals(buyer, ending.getWinner());
    }
}
