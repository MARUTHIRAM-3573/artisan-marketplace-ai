package com.artisanmarket.orders.repository;

import com.artisanmarket.orders.model.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, UUID> {

    List<OrderItem> findByOrderId(UUID orderId);

    List<OrderItem> findByOrderIdAndArtisanId(UUID orderId, UUID artisanId);

    List<OrderItem> findByArtisanId(UUID artisanId);
}
