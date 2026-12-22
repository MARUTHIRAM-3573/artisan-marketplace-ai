CREATE TABLE orders (
    id UUID NOT NULL PRIMARY KEY,
    buyer_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(32) NOT NULL DEFAULT 'PLACED' CHECK (status IN ('PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    total_amount NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(64) NOT NULL DEFAULT 'SIMULATED_CARD',
    payment_status VARCHAR(32) NOT NULL DEFAULT 'SIMULATED_PAID' CHECK (payment_status IN ('SIMULATED_PAID', 'PENDING')),
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(64) NOT NULL,
    line1 VARCHAR(255) NOT NULL,
    line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(32) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

CREATE TABLE order_items (
    id UUID NOT NULL PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    artisan_id UUID NOT NULL REFERENCES users(id),
    title_en VARCHAR(255) NOT NULL,
    title_hi VARCHAR(255),
    unit_price_snapshot NUMERIC(10, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    category VARCHAR(64),
    artisan_name VARCHAR(255),
    image_url VARCHAR(1024)
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_artisan_id ON order_items(artisan_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
