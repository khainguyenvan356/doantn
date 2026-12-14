-- Các dòng dầu lấy theo danh mục hãng. Giá và tồn kho là dữ liệu mẫu.
-- Nguồn: danh mục Castrol Việt Nam, Shell Global, LIQUI MOLY,
-- Mobil Product Data Sheets và danh mục TotalEnergies.
-- Ảnh Mobil xe máy và Mobil 1 5W-30: nhà phân phối McKupler.
-- Ảnh Mobil 1 0W-20: ảnh bao bì từ trang bán hàng, đối chiếu với danh mục Mobil.
-- TotalEnergies HI-PERF 500 Scooter 10W-40: danh mục hãng chỉ có ảnh dạng phuy.
WITH sample(brand, name, vehicle, grade, spec, price, stock, image_key) AS (
  VALUES
    ('Castrol', 'Castrol POWER1 ULTIMATE Scooter 10W-30', 'Xe ga', '10W30', 'JASO MB', 169000, 24, 'castrol-ultimate-scooter-10w30.jpg'),
    ('Castrol', 'Castrol POWER1 Scooter 4T 10W-40', 'Xe ga', '10W40', 'API SP · JASO MB', 139000, 30, 'castrol-power1-scooter-10w40.jpg'),
    ('Castrol', 'Castrol POWER1 4T 10W-40', 'Xe số', '10W40', 'API SP · JASO MA2', 149000, 26, 'castrol-power1-10w40.jpg'),
    ('Castrol', 'Castrol POWER1 ULTIMATE 4T 10W-30', 'Xe số', '10W30', 'JASO MA2', 189000, 17, 'castrol-ultimate-4t-10w30.jpg'),
    ('Castrol', 'Castrol MAGNATEC 5W-30', 'Ô tô', '5W30', 'API SP/CF · ILSAC GF-6', 570000, 12, 'castrol-magnatec-5w30.jpg'),
    ('Shell', 'Shell Advance AX7 Scooter 10W-40', 'Xe ga', '10W40', 'JASO MB', 135000, 24, 'shell-ax7-scooter-10w40.jpg'),
    ('Shell', 'Shell Advance AX7 10W-30', 'Xe số', '10W30', 'API SM · JASO MA2', 128000, 21, 'shell-ax7-10w30.webp'),
    ('Shell', 'Shell Helix Ultra 5W-40', 'Ô tô', '5W40', NULL, 735000, 14, 'shell-helix-ultra-5w40.jpg'),
    ('Shell', 'Shell Helix HX8 Synthetic 5W-30', 'Ô tô', '5W30', NULL, 585000, 16, 'shell-hx8-5w30.jpg'),
    ('Liqui Moly', 'Liqui Moly Motorbike Molygen 4T Scooter 10W-40', 'Xe ga', '10W40', 'API SN PLUS · JASO MB', 245000, 14, 'liqui-moly-scooter-10w40.png'),
    ('Liqui Moly', 'Liqui Moly Motorbike 4T Street 10W-40', 'Xe số', '10W40', 'JASO MA2', 235000, 16, 'liqui-moly-street-10w40.png'),
    ('Liqui Moly', 'Liqui Moly Molygen New Generation 5W-30', 'Ô tô', '5W30', 'API SQ · ILSAC GF-7A', 980000, 8, 'liqui-moly-molygen-5w30.png'),
    ('Mobil', 'Mobil Super Moto Scooter 10W-30', 'Xe ga', '10W30', 'API SN · JASO MB', 132000, 22, 'mobil-super-moto-scooter-10w30.jpg'),
    ('Mobil', 'Mobil Super Moto 10W-30', 'Xe số', '10W30', 'API SL · JASO MA2', 119000, 23, 'mobil-super-moto-10w30.jpg'),
    ('Mobil', 'Mobil 1 Advanced Fuel Economy 0W-20', 'Ô tô', '0W20', NULL, 790000, 11, 'mobil-1-0w20.png'),
    ('Mobil', 'Mobil 1 Advanced Full Synthetic 5W-30', 'Ô tô', '5W30', NULL, 760000, 13, 'mobil-1-5w30.jpg'),
    ('TotalEnergies', 'TotalEnergies HI-PERF 4T 500 Scooter 10W-30', 'Xe ga', '10W30', 'JASO MB', 108000, 25, 'totalenergies-scooter-10w30.webp'),
    ('TotalEnergies', 'TotalEnergies HI-PERF 4T 500 Scooter 10W-40', 'Xe ga', '10W40', 'API SL · JASO MB', 115000, 24, 'totalenergies-scooter-10w40.jpg'),
    ('TotalEnergies', 'TotalEnergies Quartz 9000 5W-40', 'Ô tô', '5W40', NULL, 595000, 12, 'total-quartz-9000-5w40.webp'),
    ('TotalEnergies', 'TotalEnergies Quartz Ineo ECS 5W-30', 'Ô tô', '5W30', 'ACEA C2', 690000, 11, 'total-quartz-ineo-ecs-5w30.jpg')
)
INSERT INTO products (
  category_id, name, vehicle_type, viscosity_grade, capacity, price, stock_quantity,
  brand, kind, specification, image, description
)
SELECT c.id, s.name, s.vehicle, s.grade,
       CASE s.image_key
         WHEN 'castrol-magnatec-5w30.jpg' THEN '4 lít'
         WHEN 'shell-hx8-5w30.jpg' THEN '4 lít'
         WHEN 'liqui-moly-molygen-5w30.png' THEN '5 lít'
         WHEN 'liqui-moly-street-10w40.png' THEN '1 lít'
         WHEN 'liqui-moly-scooter-10w40.png' THEN '1 lít'
       END,
       s.price, s.stock,
       s.brand, 'Dầu nhớt', s.spec, '/products/' || s.image_key,
       'Dầu động cơ ' || s.brand || ' dành cho ' || lower(s.vehicle) || '.'
FROM sample s
JOIN categories c ON c.name = CASE WHEN s.vehicle = 'Ô tô' THEN 'Dầu nhớt ô tô' ELSE 'Dầu nhớt xe máy' END
ON CONFLICT (name) DO UPDATE
SET image = EXCLUDED.image, updated_at = now()
WHERE NULLIF(btrim(products.image), '') IS NULL
  AND products.brand = EXCLUDED.brand
  AND products.viscosity_grade = EXCLUDED.viscosity_grade
  AND products.vehicle_type = EXCLUDED.vehicle_type
  AND products.kind = EXCLUDED.kind
  AND EXCLUDED.image IS NOT NULL;
