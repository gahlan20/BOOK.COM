-- ============================================================
-- Multilingual Migration
-- Adds AR/EN fields to products and categories.
-- Scalable: add more languages by adding new columns.
-- ============================================================

-- ---- PRODUCTS ----
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS title_ar   VARCHAR(500),
  ADD COLUMN IF NOT EXISTS title_en   VARCHAR(500),
  ADD COLUMN IF NOT EXISTS author_ar  VARCHAR(255),
  ADD COLUMN IF NOT EXISTS author_en  VARCHAR(255),
  ADD COLUMN IF NOT EXISTS description_ar TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT,
  ADD COLUMN IF NOT EXISTS short_description_ar TEXT,
  ADD COLUMN IF NOT EXISTS short_description_en TEXT;

-- Backfill existing data into the new _ar columns
UPDATE products SET
  title_ar       = title,
  author_ar      = author,
  description_ar = description
WHERE title_ar IS NULL;

-- ---- CATEGORIES ----
ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS name_ar        VARCHAR(255),
  ADD COLUMN IF NOT EXISTS name_en        VARCHAR(255),
  ADD COLUMN IF NOT EXISTS description_ar TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT;

UPDATE categories SET
  name_ar        = name,
  description_ar = description
WHERE name_ar IS NULL;

-- ---- INDEXES ----
CREATE INDEX IF NOT EXISTS idx_products_title_ar ON products USING gin(to_tsvector('arabic', coalesce(title_ar,'')));
CREATE INDEX IF NOT EXISTS idx_products_title_en ON products USING gin(to_tsvector('english', coalesce(title_en,'')));
