package com.artisanmarket.products.model;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(
        name = "product_catalog_i18n",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_product_catalog_i18n_product_language", columnNames = {"product_id", "language"})
        }
)
public class ProductCatalogI18n {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, length = 8)
    private String language; // "en" or "hi"

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    public ProductCatalogI18n() {
    }

    public ProductCatalogI18n(Product product, String language, String title, String description) {
        this.product = product;
        this.language = language;
        this.title = title;
        this.description = description;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Product getProduct() {
        return product;
    }

    public void setProduct(Product product) {
        this.product = product;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
