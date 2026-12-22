package com.artisanmarket.products.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "pricing_info")
public class PricingInfo {

    @Id
    private UUID productId;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "raw_material_cost", precision = 10, scale = 2)
    private BigDecimal rawMaterialCost;

    @Column(name = "suggested_min", precision = 10, scale = 2)
    private BigDecimal suggestedMin;

    @Column(name = "suggested_max", precision = 10, scale = 2)
    private BigDecimal suggestedMax;

    @Column(name = "recommended_price", precision = 10, scale = 2)
    private BigDecimal recommendedPrice;

    @Column(columnDefinition = "TEXT")
    private String reasoning;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public PricingInfo() {
    }

    public PricingInfo(Product product, BigDecimal rawMaterialCost, BigDecimal suggestedMin, BigDecimal suggestedMax, BigDecimal recommendedPrice, String reasoning) {
        this.product = product;
        this.rawMaterialCost = rawMaterialCost;
        this.suggestedMin = suggestedMin;
        this.suggestedMax = suggestedMax;
        this.recommendedPrice = recommendedPrice;
        this.reasoning = reasoning;
        this.createdAt = Instant.now();
    }

    public UUID getProductId() {
        return productId;
    }

    public void setProductId(UUID productId) {
        this.productId = productId;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
        if (product != null) {
            this.productId = product.getId();
        }
    }

    public BigDecimal getRawMaterialCost() {
        return rawMaterialCost;
    }

    public void setRawMaterialCost(BigDecimal rawMaterialCost) {
        this.rawMaterialCost = rawMaterialCost;
    }

    public BigDecimal getSuggestedMin() {
        return suggestedMin;
    }

    public void setSuggestedMin(BigDecimal suggestedMin) {
        this.suggestedMin = suggestedMin;
    }

    public BigDecimal getSuggestedMax() {
        return suggestedMax;
    }

    public void setSuggestedMax(BigDecimal suggestedMax) {
        this.suggestedMax = suggestedMax;
    }

    public BigDecimal getRecommendedPrice() {
        return recommendedPrice;
    }

    public void setRecommendedPrice(BigDecimal recommendedPrice) {
        this.recommendedPrice = recommendedPrice;
    }

    public String getReasoning() {
        return reasoning;
    }

    public void setReasoning(String reasoning) {
        this.reasoning = reasoning;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
