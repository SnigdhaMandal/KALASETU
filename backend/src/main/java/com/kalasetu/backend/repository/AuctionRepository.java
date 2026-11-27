package com.kalasetu.backend.repository;

import com.kalasetu.backend.entity.Auction;
import com.kalasetu.backend.entity.AuctionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface AuctionRepository extends JpaRepository<Auction, Long> {

    boolean existsByProductIdAndStatusIn(Long productId, Collection<AuctionStatus> statuses);

    List<Auction> findByProductId(Long productId);

    List<Auction> findByProductSellerIdOrderByCreatedAtDesc(Long sellerId);

    List<Auction> findByWinnerIdOrderByEndTimeDesc(Long winnerId);

    List<Auction> findByStatusAndStartTimeLessThanEqual(AuctionStatus status, LocalDateTime time);

    List<Auction> findByStatusInAndEndTimeLessThanEqual(Collection<AuctionStatus> statuses, LocalDateTime time);

    List<Auction> findAllByOrderByCreatedAtDesc();

    List<Auction> findByStatusOrderByEndTimeAsc(AuctionStatus status);
}
