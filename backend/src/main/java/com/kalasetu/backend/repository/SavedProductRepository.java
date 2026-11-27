package com.kalasetu.backend.repository;

import com.kalasetu.backend.entity.SavedProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SavedProductRepository extends JpaRepository<SavedProduct, Long> {

    List<SavedProduct> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

    Optional<SavedProduct> findByBuyerIdAndProductId(Long buyerId, Long productId);

    boolean existsByBuyerIdAndProductId(Long buyerId, Long productId);

    void deleteByBuyerIdAndProductId(Long buyerId, Long productId);

    void deleteByProductId(Long productId);
}
