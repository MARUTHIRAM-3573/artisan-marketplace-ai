package com.artisanmarket.products.repository;

import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    List<Product> findByArtisanIdOrderByCreatedAtDesc(UUID artisanId);

    Page<Product> findByArtisanIdOrderByCreatedAtDesc(UUID artisanId, Pageable pageable);

    Optional<Product> findByIdAndArtisanId(UUID id, UUID artisanId);

    Optional<Product> findByIdAndStatus(UUID id, ProductStatus status);
}
