-- Tên, cấp nhớt, dung tích và ảnh bao bì theo danh mục Motul.
-- Giá và tồn kho chỉ dùng làm dữ liệu mẫu của cửa hàng.
BEGIN;

WITH sample(name, vehicle, grade, capacity, price, stock, image) AS (
  VALUES
    ('Motul Scooter Expert LE 4T 10W-30 · 1 lít', 'Xe ga', '10W30', '1 lít', 135000, 24, '/products/motul-1.png'),
    ('Motul Scooter 4T 10W-40 · 0.8 lít', 'Xe ga', '10W40', '0.8 lít', 149000, 18, '/products/motul-2.png'),
    ('Motul Scooter Power LE 4T 5W-40 · 0.8 lít', 'Xe ga', '5W40', '0.8 lít', 209000, 16, '/products/motul-3.png'),
    ('Motul 5100 4T 10W-30 · 1 lít', 'Xe số', '10W30', '1 lít', 139000, 25, '/products/motul-4.png'),
    ('Motul 5100 4T 10W-40 · 1 lít', 'Xe số', '10W40', '1 lít', 159000, 20, '/products/motul-5.png'),
    ('Motul 5100 4T 15W-50 · 1 lít', 'Xe số', '15W50', '1 lít', 199000, 12, '/products/motul-6.png'),
    ('Motul 8100 Eco-lite Gen3 0W-20 · 5 lít', 'Ô tô', '0W20', '5 lít', 749000, 10, '/products/motul-7.png'),
    ('Motul 8100 X-cess 5W-30 · 5 lít', 'Ô tô', '5W30', '5 lít', 629000, 14, '/products/motul-8.png'),
    ('Motul 8100 X-cess Gen2 5W-40 · 1 lít', 'Ô tô', '5W40', '1 lít', 229000, 11, '/products/motul-9.png')
)
INSERT INTO products (
  category_id, name, vehicle_type, viscosity_grade, capacity, price, stock_quantity,
  brand, kind, image, description
)
SELECT c.id, s.name, s.vehicle, s.grade, s.capacity, s.price, s.stock,
       'Motul', 'Dầu nhớt', s.image, 'Dầu động cơ Motul. Đối chiếu cấp nhớt và tiêu chuẩn trong sách hướng dẫn của xe trước khi sử dụng.'
FROM sample s JOIN categories c ON c.name = CASE WHEN s.vehicle = 'Ô tô' THEN 'Dầu nhớt ô tô' ELSE 'Dầu nhớt xe máy' END
ON CONFLICT (name) DO NOTHING;

-- Giữ ID cũ và lịch sử đơn hàng; chỉ ẩn các dòng demo do seed trước tạo.
UPDATE products
SET is_active = false, updated_at = now()
WHERE is_active = true AND brand = 'Lube Center'
  AND description = 'Sản phẩm minh họa dùng để kiểm tra danh mục và giỏ hàng.'
  AND name IN (
    'Lube Center Demo Scooter 10W30 · 0.8L',
    'Lube Center Demo Scooter 10W40 · 0.8L',
    'Lube Center Demo Scooter 5W40 · 1L',
    'Lube Center Demo Moto 10W30 · 1L',
    'Lube Center Demo Moto 10W40 · 1L',
    'Lube Center Demo Moto 15W50 · 1L',
    'Lube Center Demo Auto 0W20 · 4L',
    'Lube Center Demo Auto 5W30 · 4L',
    'Lube Center Demo Auto 5W40 · 4L'
  );

-- Motul TDS 57552: API SM và JASO MB.
UPDATE products SET specification = 'API SM · JASO MB', updated_at = now()
WHERE name = 'Motul Scooter Expert LE 4T 10W-30 · 1 lít'
  AND image = '/products/motul-1.png'
  AND NULLIF(trim(specification), '') IS NULL;

COMMIT;
