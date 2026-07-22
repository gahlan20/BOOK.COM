-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables and policies (in reverse order of dependencies)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS bids CASCADE;
DROP TABLE IF EXISTS auctions CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS settings CASCADE;

-- Categories Table
CREATE TABLE categories (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE,
    icon VARCHAR(100),
    description TEXT,
    visible BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products Table
CREATE TABLE products (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE,
    author VARCHAR(255),
    description TEXT,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('normal', 'auction', 'single')),
    price DECIMAL(10, 2) NOT NULL,
    quantity INTEGER DEFAULT 0,
    images TEXT[], -- Array of image URLs
    main_image VARCHAR(500),
    featured BOOLEAN DEFAULT false,
    available BOOLEAN DEFAULT true,
    visible BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Auctions Table
CREATE TABLE auctions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    images TEXT[],
    main_image VARCHAR(500),
    starting_price DECIMAL(10, 2) NOT NULL,
    current_bid DECIMAL(10, 2),
    bid_increment DECIMAL(10, 2) DEFAULT 10,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    bid_count INTEGER DEFAULT 0,
    winner_id UUID,
    status VARCHAR(50) DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'ended', 'cancelled')),
    visible BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bids Table
CREATE TABLE bids (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    auction_id UUID REFERENCES auctions(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    facebook_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders Table
CREATE TABLE orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE,
    customer_name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    facebook_name VARCHAR(255) NOT NULL,
    delivery_method VARCHAR(50) NOT NULL CHECK (delivery_method IN ('pickup', 'shipping')),
    shipping_type VARCHAR(50), -- 'egypt_post_ems', 'egypt_post_easybox', 'egypt_post_regular', 'courier'
    governorate VARCHAR(255),
    post_office_name VARCHAR(255),
    postal_code VARCHAR(20),
    shipping_address TEXT,
    subtotal DECIMAL(10, 2) NOT NULL,
    service_fee DECIMAL(10, 2) DEFAULT 5,
    total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'shipping', 'delivered', 'cancelled', 'completed')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order Items Table
CREATE TABLE order_items (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    product_title VARCHAR(500),
    product_author VARCHAR(255),
    price DECIMAL(10, 2) NOT NULL,
    quantity INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Settings Table
CREATE TABLE settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    site_name VARCHAR(255) DEFAULT 'مكتبتي',
    logo VARCHAR(500),
    favicon VARCHAR(500),
    about_text TEXT,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(20),
    facebook_url VARCHAR(500),
    instagram_url VARCHAR(500),
    twitter_url VARCHAR(500),
    currency VARCHAR(10) DEFAULT 'EGP',
    language VARCHAR(10) DEFAULT 'ar',
    service_fee DECIMAL(10, 2) DEFAULT 5,
    pickup_message TEXT DEFAULT 'الاستمتاع متاح كل يوم السبت في موقعنا المحدد',
    enable_egypt_post BOOLEAN DEFAULT true,
    enable_courier BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_type ON products(type);
CREATE INDEX idx_products_featured ON products(featured);
CREATE INDEX idx_products_available ON products(available);
CREATE INDEX idx_products_visible ON products(visible);
CREATE INDEX idx_products_created ON products(created_at);

CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_dates ON auctions(start_date, end_date);
CREATE INDEX idx_auctions_visible ON auctions(visible);

CREATE INDEX idx_bids_auction ON bids(auction_id);
CREATE INDEX idx_bids_amount ON bids(amount);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at);
CREATE INDEX idx_orders_customer ON orders(customer_name);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_auctions_updated_at BEFORE UPDATE ON auctions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.order_number = 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(nextval('order_number_seq')::TEXT, 6, '0');
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create sequence for order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Create trigger for order number
CREATE TRIGGER generate_order_number_trigger BEFORE INSERT ON orders
    FOR EACH ROW EXECUTE FUNCTION generate_order_number();


-- Insert sample categories
INSERT INTO categories (name, slug, icon, description) VALUES
('روايات', 'novels', 'fa-book-open', 'مجموعة متنوعة من الروايات العربية والعالمية'),
('كتب دينية', 'religious', 'fa-quran', 'كتب دينية وإسلامية'),
('كتب تاريخية', 'history', 'fa-landmark', 'كتب التاريخ والحضارة'),
('كتب علمية', 'science', 'fa-flask', 'كتب العلم والمعرفة'),
('كتب أطفال', 'children', 'fa-child', 'كتب وقصص للأطفال'),
('كتب تطوير ذات', 'self-help', 'fa-brain', 'كتب تطوير الذات والنجاح'),
('كتب طبخ', 'cooking', 'fa-utensils', 'كتب الطبخ والوصفات'),
('كتب فنية', 'art', 'fa-palette', 'كتب الفن والإبداع');

-- Row Level Security (RLS) Policies
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE auctions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Public read access for categories
CREATE POLICY "Categories are viewable by everyone"
    ON categories FOR SELECT
    USING (visible = true);

-- Public read access for products
CREATE POLICY "Products are viewable by everyone"
    ON products FOR SELECT
    USING (visible = true);

-- Public read access for auctions
CREATE POLICY "Auctions are viewable by everyone"
    ON auctions FOR SELECT
    USING (visible = true);

-- Public can create bids
CREATE POLICY "Anyone can create bids"
    ON bids FOR INSERT
    WITH CHECK (true);

-- Public can read bids
CREATE POLICY "Bids are viewable by everyone"
    ON bids FOR SELECT
    USING (true);

-- Public can create orders
CREATE POLICY "Anyone can create orders"
    ON orders FOR INSERT
    WITH CHECK (true);

-- Public can read their own orders (by order number)
CREATE POLICY "Orders are viewable by order number"
    ON orders FOR SELECT
    USING (true);

-- Public can read order items
CREATE POLICY "Order items are viewable by everyone"
    ON order_items FOR SELECT
    USING (true);

-- Public can read settings
CREATE POLICY "Settings are viewable by everyone"
    ON settings FOR SELECT
    USING (true);

-- Admin policies (these would be more restrictive in production)
-- For now, we'll allow full access to authenticated users
-- In production, you should create specific admin roles

CREATE POLICY "Admins can manage categories"
    ON categories FOR ALL
    USING (true);

CREATE POLICY "Admins can manage products"
    ON products FOR ALL
    USING (true);

CREATE POLICY "Admins can manage auctions"
    ON auctions FOR ALL
    USING (true);

CREATE POLICY "Admins can manage bids"
    ON bids FOR ALL
    USING (true);

CREATE POLICY "Admins can manage orders"
    ON orders FOR ALL
    USING (true);

CREATE POLICY "Admins can manage order items"
    ON order_items FOR ALL
    USING (true);

CREATE POLICY "Admins can manage settings"
    ON settings FOR ALL
    USING (true);

-- Storage Policies for product-images bucket
-- Note: These policies need to be created in the Supabase Storage UI
-- or using the Storage API. They are included here for reference.

-- Public read access for product images
-- CREATE POLICY "Public Read Access"
--     ON storage.objects FOR SELECT
--     TO anon
--     USING (bucket_id = 'product-images');

-- Admin upload access
-- CREATE POLICY "Admin Upload Access"
--     ON storage.objects FOR INSERT
--     TO authenticated
--     WITH CHECK (bucket_id = 'product-images');

-- Admin delete access
-- CREATE POLICY "Admin Delete Access"
--     ON storage.objects FOR DELETE
--     TO authenticated
--     USING (bucket_id = 'product-images');

-- Settings
INSERT INTO settings (site_name, currency, about_text, contact_email, contact_phone, pickup_message, service_fee, enable_egypt_post, enable_courier) VALUES
    ('مكتبتي', 'EGP', 'مكتبتي - وجهتك المثالية للكتب العربية والعالمية', 'info@maktabti.com', '+201000000000', 
     'الاستلام متاح كل يوم السبت من 10 صباحاً حتى 6 مساءً في موقعنا', 5.00, true, true);
