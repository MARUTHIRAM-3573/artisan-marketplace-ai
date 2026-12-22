package com.artisanmarket.products.repository;

import com.artisanmarket.products.model.PricingInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PricingInfoRepository extends JpaRepository<PricingInfo, UUID> {
}
