package com.artisanmarket.marketplace.service;

import com.artisanmarket.categories.dto.CategoryResponse;
import com.artisanmarket.categories.service.CategoryService;
import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.marketplace.dto.ProductDetailResponse;
import com.artisanmarket.marketplace.dto.ProductSummaryResponse;
import com.artisanmarket.products.model.Product;
import com.artisanmarket.products.model.ProductCatalogI18n;
import com.artisanmarket.products.model.ProductStatus;
import com.artisanmarket.products.repository.ProductRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class MarketplaceQueryService {

    private final ProductRepository productRepository;
    private final CategoryService categoryService;

    public MarketplaceQueryService(ProductRepository productRepository, CategoryService categoryService) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
    }

    public List<ProductSummaryResponse> getPublishedProducts(int page, int size, String categoryId, String q) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "publishedAt"));

        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Strictly filter by PUBLISHED status
            predicates.add(cb.equal(root.get("status"), ProductStatus.PUBLISHED));

            // Optional category filter (matches id or slug)
            if (categoryId != null && !categoryId.isBlank()) {
                String catLower = categoryId.toLowerCase().trim();
                predicates.add(cb.or(
                        cb.equal(cb.lower(root.get("category").get("id")), catLower),
                        cb.equal(cb.lower(root.get("category").get("slug")), catLower)
                ));
            }

            // Optional search query q (matches en/hi title and description)
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.toLowerCase().trim() + "%";
                Join<Product, ProductCatalogI18n> i18nJoin = root.join("catalogI18nList", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(i18nJoin.get("title")), pattern),
                        cb.like(cb.lower(i18nJoin.get("description")), pattern)
                ));
                if (query != null) {
                    query.distinct(true);
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return productRepository.findAll(spec, pageable)
                .map(ProductSummaryResponse::fromEntity)
                .getContent();
    }

    public ProductDetailResponse getPublishedProductDetail(UUID id) {
        Product product = productRepository.findByIdAndStatus(id, ProductStatus.PUBLISHED)
                .orElseThrow(() -> new ApiException("Product not found", "not_found", HttpStatus.NOT_FOUND));

        return ProductDetailResponse.fromEntity(product);
    }

    public List<CategoryResponse> getMarketplaceCategories() {
        return categoryService.getAllCategories();
    }
}
