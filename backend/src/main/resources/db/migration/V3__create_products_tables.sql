CREATE TABLE products (
    id UUID NOT NULL PRIMARY KEY,
    artisan_id UUID NOT NULL REFERENCES users(id),
    category_id VARCHAR(64) REFERENCES categories(id),
    status VARCHAR(32) NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('PUBLISHED', 'UNPUBLISHED')),
    final_price NUMERIC(10, 2) NOT NULL,
    materials TEXT ARRAY,
    keywords TEXT ARRAY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_products_artisan_id ON products(artisan_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_status ON products(status);

CREATE TABLE product_images (
    id UUID NOT NULL PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_type VARCHAR(32) NOT NULL CHECK (image_type IN ('ORIGINAL', 'ENHANCED')),
    url VARCHAR(1024) NOT NULL,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_product_images_product_id ON product_images(product_id);

CREATE TABLE product_catalog_i18n (
    id UUID NOT NULL PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    language VARCHAR(8) NOT NULL CHECK (language IN ('en', 'hi')),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    CONSTRAINT uq_product_catalog_i18n_product_language UNIQUE (product_id, language)
);

CREATE INDEX idx_product_catalog_i18n_product_id ON product_catalog_i18n(product_id);

CREATE TABLE pricing_info (
    product_id UUID NOT NULL PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    raw_material_cost NUMERIC(10, 2),
    suggested_min NUMERIC(10, 2),
    suggested_max NUMERIC(10, 2),
    recommended_price NUMERIC(10, 2),
    reasoning TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
