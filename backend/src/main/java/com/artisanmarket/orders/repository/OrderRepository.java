package com.artisanmarket.orders.repository;

import com.artisanmarket.orders.model.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {

    Page<Order> findByBuyerIdOrderByCreatedAtDesc(UUID buyerId, Pageable pageable);

    Optional<Order> findByIdAndBuyerId(UUID id, UUID buyerId);

    @Query("SELECT DISTINCT o FROM Order o JOIN o.items i WHERE i.artisanId = :artisanId ORDER BY o.createdAt DESC")
    Page<Order> findByArtisanId(@Param("artisanId") UUID artisanId, Pageable pageable);

    @Query("SELECT DISTINCT o FROM Order o JOIN o.items i WHERE o.id = :orderId AND i.artisanId = :artisanId")
    Optional<Order> findByIdAndArtisanId(@Param("orderId") UUID orderId, @Param("artisanId") UUID artisanId);
}
