package com.kalasetu.backend.service;

import com.kalasetu.backend.dto.AuctionRequest;
import com.kalasetu.backend.dto.AuctionResponse;
import com.kalasetu.backend.dto.BidResponse;
import com.kalasetu.backend.entity.*;
import com.kalasetu.backend.exception.BadRequestException;
import com.kalasetu.backend.exception.ConflictException;
import com.kalasetu.backend.exception.ForbiddenException;
import com.kalasetu.backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

class AuctionLifecycleAndBidTest {

    private Map<Long, Auction> auctions;
    private Map<Long, Product> products;
    private Map<Long, User> users;
    private List<Bid> bids;
    private long nextId;

    private AuctionService auctionService;
    private BidService bidService;

    private User seller;
    private User buyer;
    private Product product;

    @BeforeEach
    void setUp() {
        auctions = new LinkedHashMap<>();
        products = new LinkedHashMap<>();
        users = new LinkedHashMap<>();
        bids = new ArrayList<>();
        nextId = 100L;

        AuctionRepository auctionRepo = proxy(AuctionRepository.class, (method, args) -> switch (method) {
            case "findById" -> Optional.ofNullable(auctions.get((Long) args[0]));
            case "existsById" -> auctions.containsKey((Long) args[0]);
            case "save" -> {
                Auction a = (Auction) args[0];
                if (a.getId() == null) a.setId(nextId++);
                auctions.put(a.getId(), a);
                yield a;
            }
            case "saveAll" -> {
                @SuppressWarnings("unchecked")
                Iterable<Auction> list = (Iterable<Auction>) args[0];
                list.forEach(a -> auctions.put(a.getId(), a));
                yield list;
            }
            case "existsByProductIdAndStatusIn" -> {
                Long pid = (Long) args[0];
                @SuppressWarnings("unchecked")
                Collection<AuctionStatus> statuses = (Collection<AuctionStatus>) args[1];
                yield auctions.values().stream()
                        .anyMatch(a -> a.getProduct().getId().equals(pid) && statuses.contains(a.getStatus()));
            }
            case "findByStatusAndStartTimeLessThanEqual" -> {
                AuctionStatus status = (AuctionStatus) args[0];
                LocalDateTime time = (LocalDateTime) args[1];
                yield auctions.values().stream()
                        .filter(a -> a.getStatus() == status && !a.getStartTime().isAfter(time))
                        .toList();
            }
            case "findByStatusInAndEndTimeLessThanEqual" -> {
                @SuppressWarnings("unchecked")
                Collection<AuctionStatus> statuses = (Collection<AuctionStatus>) args[0];
                LocalDateTime time = (LocalDateTime) args[1];
                yield auctions.values().stream()
                        .filter(a -> statuses.contains(a.getStatus()) && !a.getEndTime().isAfter(time))
                        .toList();
            }
            default -> throw new UnsupportedOperationException(method);
        });

        ProductRepository productRepo = proxy(ProductRepository.class, (method, args) -> switch (method) {
            case "findById" -> Optional.ofNullable(products.get((Long) args[0]));
            default -> throw new UnsupportedOperationException(method);
        });

        BidRepository bidRepo = proxy(BidRepository.class, (method, args) -> switch (method) {
            case "save" -> {
                Bid b = (Bid) args[0];
                if (b.getId() == null) b.setId(nextId++);
                bids.add(b);
                yield b;
            }
            case "countByAuctionId" -> {
                Long aid = (Long) args[0];
                yield bids.stream().filter(b -> b.getAuction().getId().equals(aid)).count();
            }
            case "findTopByAuctionIdOrderByAmountDescBidTimeAsc" -> {
                Long aid = (Long) args[0];
                yield bids.stream()
                        .filter(b -> b.getAuction().getId().equals(aid))
                        .max(Comparator.comparing(Bid::getAmount));
            }
            default -> throw new UnsupportedOperationException(method);
        });

        UserRepository userRepo = proxy(UserRepository.class, (method, args) -> switch (method) {
            case "findById" -> Optional.ofNullable(users.get((Long) args[0]));
            default -> throw new UnsupportedOperationException(method);
        });

        SellerProfileRepository sellerProfileRepo = proxy(SellerProfileRepository.class, (method, args) ->
                "findByUserId".equals(method) ? Optional.empty() : List.of());

        auctionService = new AuctionService(auctionRepo, productRepo, bidRepo, sellerProfileRepo);
        bidService = new BidService(bidRepo, auctionRepo, userRepo, auctionService);

        seller = new User();
        seller.setId(1L);
        seller.setName("Ritu Sharma");
        seller.setRole(Role.SELLER);
        users.put(1L, seller);

        buyer = new User();
        buyer.setId(2L);
        buyer.setName("Kabir Rao");
        buyer.setRole(Role.BUYER);
        users.put(2L, buyer);

        Category category = new Category("Paintings", "Original paintings");
        category.setId(1L);

        product = new Product();
        product.setId(10L);
        product.setTitle("Madhubani Peacock");
        product.setDescription("Hand-painted on handmade paper");
        product.setSeller(seller);
        product.setCategory(category);
        products.put(10L, product);
    }

    @Test
    void createAuction_immediatelyActiveWhenStartTimeInPast_andSetsMinimumIncrement() {
        AuctionRequest request = new AuctionRequest();
        request.setProductId(10L);
        request.setStartingPrice(new BigDecimal("1500.00"));
        request.setMinimumIncrement(new BigDecimal("100.00"));
        request.setStartTime(LocalDateTime.now().minusMinutes(5));
        request.setEndTime(LocalDateTime.now().plusHours(2));

        AuctionResponse response = auctionService.createAuction(request, 1L);

        assertEquals(AuctionStatus.ACTIVE, response.getStatus());
        assertNull(response.getCurrentHighestBid());
        assertEquals(new BigDecimal("1500.00"), response.getStartingPrice());
        assertEquals(new BigDecimal("100.00"), response.getMinimumIncrement());
    }

    @Test
    void createAuction_rejectsDuplicateActiveAuctionForSameProduct() {
        AuctionRequest request = new AuctionRequest();
        request.setProductId(10L);
        request.setStartingPrice(new BigDecimal("1500.00"));
        request.setMinimumIncrement(new BigDecimal("50.00"));
        request.setStartTime(LocalDateTime.now().plusHours(1));
        request.setEndTime(LocalDateTime.now().plusHours(5));

        auctionService.createAuction(request, 1L);
        assertThrows(ConflictException.class, () -> auctionService.createAuction(request, 1L));
    }

    @Test
    void placeBid_enforcesMinimumIncrement_andRejectsSelfBid() {
        Auction auction = new Auction();
        auction.setId(100L);
        auction.setProduct(product);
        auction.setStartingPrice(new BigDecimal("1500.00"));
        auction.setMinimumIncrement(new BigDecimal("100.00"));
        auction.setCurrentHighestBid(null);
        auction.setStartTime(LocalDateTime.now().minusMinutes(10));
        auction.setEndTime(LocalDateTime.now().plusHours(1));
        auction.setStatus(AuctionStatus.ACTIVE);
        auctions.put(100L, auction);

        BidResponse firstBid = bidService.placeBid(100L, 2L, new BigDecimal("1500.00"));
        assertEquals(new BigDecimal("1500.00"), firstBid.getAmount());
        assertEquals(new BigDecimal("1500.00"), auction.getCurrentHighestBid());

        // Subsequent bids must be strictly higher than 1500
        assertThrows(BadRequestException.class,
                () -> bidService.placeBid(100L, 2L, new BigDecimal("1500.00")));

        BidResponse secondBid = bidService.placeBid(100L, 2L, new BigDecimal("1550.00"));
        assertEquals(new BigDecimal("1550.00"), secondBid.getAmount());

        assertThrows(ForbiddenException.class,
                () -> bidService.placeBid(100L, 1L, new BigDecimal("2000.00")));
    }

    @Test
    void syncAuctionStatuses_transitionsAndAssignsWinner() {
        Auction upcoming = new Auction();
        upcoming.setId(1L);
        upcoming.setProduct(product);
        upcoming.setStartingPrice(new BigDecimal("1000.00"));
        upcoming.setStartTime(LocalDateTime.now().minusMinutes(1));
        upcoming.setEndTime(LocalDateTime.now().plusHours(1));
        upcoming.setStatus(AuctionStatus.UPCOMING);
        auctions.put(1L, upcoming);

        Auction ending = new Auction();
        ending.setId(2L);
        ending.setProduct(product);
        ending.setStartingPrice(new BigDecimal("1000.00"));
        ending.setStartTime(LocalDateTime.now().minusHours(2));
        ending.setEndTime(LocalDateTime.now().minusMinutes(1));
        ending.setStatus(AuctionStatus.ACTIVE);
        auctions.put(2L, ending);

        Bid winningBid = new Bid();
        winningBid.setId(300L);
        winningBid.setAuction(ending);
        winningBid.setBidder(buyer);
        winningBid.setAmount(new BigDecimal("2500.00"));
        bids.add(winningBid);

        auctionService.syncAuctionStatuses();

        assertEquals(AuctionStatus.ACTIVE, upcoming.getStatus());
        assertEquals(AuctionStatus.ENDED, ending.getStatus());
        assertEquals(buyer, ending.getWinner());
    }

    @Test
    void cancelAuction_allowsSellerWhenNoBids_andRejectsWhenBidsExist() {
        Auction auction = new Auction();
        auction.setId(105L);
        auction.setProduct(product);
        auction.setStartingPrice(new BigDecimal("1200.00"));
        auction.setStartTime(LocalDateTime.now().plusHours(1));
        auction.setEndTime(LocalDateTime.now().plusHours(4));
        auction.setStatus(AuctionStatus.UPCOMING);
        auctions.put(105L, auction);

        AuctionResponse cancelled = auctionService.cancelAuction(105L, 1L);
        assertEquals(AuctionStatus.CANCELLED, cancelled.getStatus());

        Auction activeWithBid = new Auction();
        activeWithBid.setId(106L);
        activeWithBid.setProduct(product);
        activeWithBid.setStartingPrice(new BigDecimal("1200.00"));
        activeWithBid.setStartTime(LocalDateTime.now().minusMinutes(5));
        activeWithBid.setEndTime(LocalDateTime.now().plusHours(4));
        activeWithBid.setStatus(AuctionStatus.ACTIVE);
        auctions.put(106L, activeWithBid);

        Bid bid = new Bid();
        bid.setId(301L);
        bid.setAuction(activeWithBid);
        bid.setBidder(buyer);
        bid.setAmount(new BigDecimal("1200.00"));
        bids.add(bid);

        assertThrows(ConflictException.class, () -> auctionService.cancelAuction(106L, 1L));
    }

    @FunctionalInterface
    private interface RepoHandler {
        Object handle(String methodName, Object[] args);
    }

    @SuppressWarnings("unchecked")
    private <T> T proxy(Class<T> type, RepoHandler handler) {
        return (T) Proxy.newProxyInstance(
                type.getClassLoader(),
                new Class<?>[]{type},
                (p, method, args) -> handler.handle(method.getName(), args));
    }
}
