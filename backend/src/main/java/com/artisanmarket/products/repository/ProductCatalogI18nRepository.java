package com.artisanmarket.products.repository;

import com.artisanmarket.products.model.ProductCatalogI18n;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductCatalogI18nRepository extends JpaRepository<ProductCatalogI18n, UUID> {

    List<ProductCatalogI18n> findByProductId(UUID productId);

    Optional<ProductCatalogI18n> findByProductIdAndLanguage(UUID productId, String language);
}
