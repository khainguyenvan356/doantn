BEGIN;

CREATE SEQUENCE IF NOT EXISTS order_code_seq START 1;

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(32) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  address TEXT,
  role VARCHAR(16) NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER','ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  image TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(240) NOT NULL UNIQUE,
  image TEXT,
  price NUMERIC(14,2) NOT NULL CHECK (price > 0),
  discount_price NUMERIC(14,2) CHECK (discount_price IS NULL OR (discount_price > 0 AND discount_price <= price)),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  viscosity_grade VARCHAR(32),
  capacity VARCHAR(64),
  brand VARCHAR(100),
  vehicle_type VARCHAR(40),
  kind VARCHAR(40) NOT NULL DEFAULT 'Dầu nhớt',
  origin VARCHAR(120),
  specification VARCHAR(240),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_code VARCHAR(40) NOT NULL UNIQUE DEFAULT ('LC-' || to_char(now(),'YYMMDD') || '-' || lpad(nextval('order_code_seq')::text,5,'0')),
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  order_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  total_amount NUMERIC(14,2) NOT NULL CHECK(total_amount >= 0),
  status VARCHAR(40) NOT NULL DEFAULT 'Chờ xác nhận' CHECK(status IN ('Chờ xác nhận','Đang đóng gói','Đang giao','Hoàn thành','Đã hủy')),
  cancellation_requested BOOLEAN NOT NULL DEFAULT FALSE,
  cancellation_reason TEXT,
  shipping_address TEXT NOT NULL,
  payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('COD','BANK_TRANSFER')),
  receiver_name VARCHAR(160) NOT NULL,
  receiver_phone VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancellation_requested BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

CREATE TABLE IF NOT EXISTS order_details (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK(unit_price >= 0),
  total_price NUMERIC(14,2) NOT NULL CHECK(total_price >= 0)
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGSERIAL PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity_delta INTEGER NOT NULL CHECK(quantity_delta <> 0),
  note TEXT NOT NULL,
  order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id) WHERE is_active=true;
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING GIN (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(brand,'')));
CREATE INDEX IF NOT EXISTS idx_orders_user_date ON orders(user_id,order_date DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status_date ON orders(status,order_date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date ON stock_movements(product_id,created_at DESC);

COMMIT;
