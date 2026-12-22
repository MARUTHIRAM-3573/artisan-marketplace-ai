package com.artisanmarket.products.repository;

import com.artisanmarket.categories.model.Category;
import com.artisanmarket.categories.repository.CategoryRepository;
import com.artisanmarket.products.model.*;
import com.artisanmarket.users.model.Role;
import com.artisanmarket.users.model.User;
import com.artisanmarket.users.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class ProductRepositoryTest {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private User artisan;
    private Category category;

    @BeforeEach
    void setUp() {
        productRepository.deleteAll();
        userRepository.deleteAll();

        artisan = new User("Artisan Test", "artisan_repo_test@example.com", "hash", Role.ARTISAN, "en");
        artisan = userRepository.save(artisan);

        category = categoryRepository.findById("textiles").orElseGet(() ->
                categoryRepository.save(new Category("textiles", "textiles", "Textiles", "Textiles", "वस्त्र व हथकरघा", "Desc En", "Desc Hi", "🧵"))
        );
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
        productRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("Product persistence works with TEXT[] materials and keywords, cascade images and catalog")
    void testProductPersistenceAndArrayRoundTrip() {
        Product product = new Product(artisan, category, new BigDecimal("1999.50"));
        product.setStatus(ProductStatus.PUBLISHED);
        product.setMaterials(List.of("Organic Cotton", "Natural Indigo Dye"));
        product.setKeywords(List.of("handloom", "sustainable", "indigo", "cotton"));
        product.setPublishedAt(Instant.now());

        product.addImage(new ProductImage(product, ImageType.ENHANCED, "https://example.com/enhanced.jpg", 0));
        product.addImage(new ProductImage(product, ImageType.ORIGINAL, "https://example.com/orig.jpg", 1));

        product.addCatalogI18n(new ProductCatalogI18n(product, "en", "Indigo Cotton Kurta", "Pure cotton kurta with natural indigo"));
        product.addCatalogI18n(new ProductCatalogI18n(product, "hi", "इंडिगो सूती कुर्ता", "प्राकृतिक नील रंगा हुआ शुद्ध सूती कुर्ता"));

        PricingInfo pricingInfo = new PricingInfo(
                product,
                new BigDecimal("600.00"),
                new BigDecimal("1500.00"),
                new BigDecimal("2500.00"),
                new BigDecimal("2000.00"),
                "Derived from raw material cost and labor"
        );
        product.setPricingInfo(pricingInfo);

        Product saved = productRepository.saveAndFlush(product);

        Optional<Product> foundOpt = productRepository.findById(saved.getId());
        assertThat(foundOpt).isPresent();

        Product found = foundOpt.get();
        assertThat(found.getFinalPrice()).isEqualByComparingTo("1999.50");
        assertThat(found.getStatus()).isEqualTo(ProductStatus.PUBLISHED);
        assertThat(found.getMaterials()).containsExactly("Organic Cotton", "Natural Indigo Dye");
        assertThat(found.getKeywords()).containsExactly("handloom", "sustainable", "indigo", "cotton");
        assertThat(found.getImages()).hasSize(2);
        assertThat(found.getCatalogI18nList()).hasSize(2);
        assertThat(found.getPricingInfo()).isNotNull();
        assertThat(found.getPricingInfo().getRecommendedPrice()).isEqualByComparingTo("2000.00");
    }

    @Test
    @DisplayName("findByArtisanIdOrderByCreatedAtDesc returns only products belonging to that artisan")
    void testFindByArtisanId() {
        User otherArtisan = userRepository.save(new User("Other Artisan", "other_artisan@example.com", "hash", Role.ARTISAN, "hi"));

        Product p1 = new Product(artisan, category, new BigDecimal("500.00"));
        p1.setMaterials(List.of("Wood"));
        p1.setKeywords(List.of("wood"));
        productRepository.save(p1);

        Product p2 = new Product(otherArtisan, category, new BigDecimal("800.00"));
        p2.setMaterials(List.of("Metal"));
        p2.setKeywords(List.of("brass"));
        productRepository.save(p2);

        List<Product> artisanProducts = productRepository.findByArtisanIdOrderByCreatedAtDesc(artisan.getId());
        assertThat(artisanProducts).hasSize(1);
        assertThat(artisanProducts.get(0).getArtisan().getId()).isEqualTo(artisan.getId());
    }
}
