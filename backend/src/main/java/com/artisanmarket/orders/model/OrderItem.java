package com.artisanmarket.orders.model;

import com.artisanmarket.products.model.Product;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "artisan_id", nullable = false)
    private UUID artisanId;

    @Column(name = "title_en", nullable = false)
    private String titleEn;

    @Column(name = "title_hi")
    private String titleHi;

    @Column(name = "unit_price_snapshot", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPriceSnapshot;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "category", length = 64)
    private String category;

    @Column(name = "artisan_name")
    private String artisanName;

    @Column(name = "image_url", length = 1024)
    private String imageUrl;

    public OrderItem() {
        this.id = UUID.randomUUID();
    }

    public OrderItem(Order order, Product product, UUID artisanId, String titleEn, String titleHi,
                     BigDecimal unitPriceSnapshot, Integer quantity, String category,
                     String artisanName, String imageUrl) {
        this.id = UUID.randomUUID();
        this.order = order;
        this.product = product;
        this.artisanId = artisanId;
        this.titleEn = titleEn;
        this.titleHi = titleHi;
        this.unitPriceSnapshot = unitPriceSnapshot;
        this.quantity = quantity;
        this.category = category;
        this.artisanName = artisanName;
        this.imageUrl = imageUrl;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Order getOrder() {
        return order;
    }

    public void setOrder(Order order) {
        this.order = order;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public UUID getArtisanId() {
        return artisanId;
    }

    public void setArtisanId(UUID artisanId) {
        this.artisanId = artisanId;
    }

    public String getTitleEn() {
        return titleEn;
    }

    public void setTitleEn(String titleEn) {
        this.titleEn = titleEn;
    }

    public String getTitleHi() {
        return titleHi;
    }

    public void setTitleHi(String titleHi) {
        this.titleHi = titleHi;
    }

    public BigDecimal getUnitPriceSnapshot() {
        return unitPriceSnapshot;
    }

    public void setUnitPriceSnapshot(BigDecimal unitPriceSnapshot) {
        this.unitPriceSnapshot = unitPriceSnapshot;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getArtisanName() {
        return artisanName;
    }

    public void setArtisanName(String artisanName) {
        this.artisanName = artisanName;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
