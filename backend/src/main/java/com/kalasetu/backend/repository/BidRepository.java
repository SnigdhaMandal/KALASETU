package com.kalasetu.backend.repository;

import com.kalasetu.backend.entity.Bid;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BidRepository extends JpaRepository<Bid, Long> {

    Optional<Bid> findTopByAuctionIdOrderByAmountDescBidTimeAsc(Long auctionId);

    List<Bid> findByAuctionIdOrderByBidTimeDesc(Long auctionId);

    List<Bid> findByBidderIdOrderByBidTimeDesc(Long bidderId);

    long countByAuctionId(Long auctionId);

    long countByAuctionProductSellerId(Long sellerId);

    void deleteByAuctionId(Long auctionId);
}
