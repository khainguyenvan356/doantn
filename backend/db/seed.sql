INSERT INTO categories(name,description) VALUES
('Dầu nhớt xe máy','Dầu động cơ, dầu hộp số dành cho xe máy.'),
('Dầu nhớt ô tô','Dầu động cơ và dầu truyền động dành cho ô tô.'),
('Dung dịch','Nước làm mát, dầu phanh và dung dịch chăm sóc xe.'),
('Phụ kiện','Dụng cụ và phụ tùng phục vụ bảo dưỡng, thay dầu.')
ON CONFLICT(name) DO NOTHING;

INSERT INTO products(category_id,name,price,discount_price,stock_quantity,viscosity_grade,capacity,brand,vehicle_type,kind,origin,specification,description) VALUES
((SELECT id FROM categories WHERE name='Dầu nhớt xe máy'),'Motul 3100 Gold 4T',195000,185000,38,'10W40','1 lít','Motul','Xe số','Dầu nhớt','Pháp','API SN · JASO MA2','Dầu động cơ xe máy 4 thì.'),
((SELECT id FROM categories WHERE name='Dầu nhớt xe máy'),'Castrol Power1 Ultimate',245000,NULL,25,'10W40','1 lít','Castrol','Xe ga','Dầu nhớt','Thái Lan','API SN · JASO MA2','Dầu nhớt hiệu suất cao cho xe máy.'),
((SELECT id FROM categories WHERE name='Dầu nhớt ô tô'),'Shell Helix Ultra',890000,NULL,16,'5W30','4 lít','Shell','Ô tô','Dầu nhớt','Singapore','API SP · ACEA C3','Dầu động cơ tổng hợp cho ô tô.'),
((SELECT id FROM categories WHERE name='Dầu nhớt xe máy'),'Motul Scooter Expert LE',165000,NULL,31,'10W40','0.8 lít','Motul','Xe ga','Dầu nhớt','Việt Nam','API SL · JASO MB','Dầu động cơ dành cho xe tay ga.'),
((SELECT id FROM categories WHERE name='Dầu nhớt ô tô'),'Castrol GTX Ultraclean',520000,495000,12,'5W30','4 lít','Castrol','Ô tô','Dầu nhớt','Malaysia','API SP · ILSAC GF-6','Dầu động cơ ô tô.'),
((SELECT id FROM categories WHERE name='Dầu nhớt xe máy'),'Shell Advance AX7',178000,NULL,29,'10W40','1 lít','Shell','Xe số','Dầu nhớt','Việt Nam','API SN · JASO MA2','Dầu nhớt bảo vệ động cơ xe máy.'),
((SELECT id FROM categories WHERE name='Dung dịch'),'Liqui Moly Motorbike Engine Flush',185000,NULL,20,NULL,'250 ml','Liqui Moly','Xe máy','Dung dịch','Đức','Dùng trước khi thay dầu','Dung dịch vệ sinh động cơ trước khi thay dầu.'),
((SELECT id FROM categories WHERE name='Dung dịch'),'Motul Motocool Expert',225000,NULL,24,NULL,'1 lít','Motul','Xe máy','Dung dịch','Pháp','Nước làm mát động cơ xe máy','Dung dịch làm mát động cơ.'),
((SELECT id FROM categories WHERE name='Dung dịch'),'Liqui Moly Injection Cleaner',210000,NULL,18,NULL,'300 ml','Liqui Moly','Ô tô','Dung dịch','Đức','Phụ gia vệ sinh hệ thống nhiên liệu','Dung dịch vệ sinh kim phun.'),
((SELECT id FROM categories WHERE name='Phụ kiện'),'Lọc dầu Bosch Premium',165000,NULL,7,NULL,'1 chiếc','Bosch','Ô tô','Phụ kiện','Theo lô sản xuất','Kiểm tra mã lọc theo dòng xe','Lọc dầu động cơ ô tô.'),
((SELECT id FROM categories WHERE name='Phụ kiện'),'Phễu châm dầu đa năng',49000,NULL,42,NULL,'1 chiếc','Lube Center','Xe máy, Ô tô','Phụ kiện','Việt Nam','Hạn chế đổ tràn khi châm dầu','Phễu hỗ trợ châm dầu gọn sạch.'),
((SELECT id FROM categories WHERE name='Phụ kiện'),'Khay hứng dầu thải 8 lít',129000,NULL,15,NULL,'8 lít','Lube Center','Xe máy, Ô tô','Phụ kiện','Việt Nam','Dụng cụ thay dầu','Khay hứng dầu khi bảo dưỡng.'),
((SELECT id FROM categories WHERE name='Dầu nhớt xe máy'),'Motul Gear 300 75W90',285000,NULL,13,'75W90','1 lít','Motul','Xe máy','Dầu nhớt','Pháp','Dầu bánh răng xe máy','Dầu hộp số xe máy.'),
((SELECT id FROM categories WHERE name='Dung dịch'),'Nước làm mát ô tô Bosch',155000,NULL,19,NULL,'1 lít','Bosch','Ô tô','Dung dịch','Đức','Dung dịch làm mát pha sẵn','Nước làm mát dành cho ô tô.'),
((SELECT id FROM categories WHERE name='Dung dịch'),'Motul DOT 4 Brake Fluid',195000,NULL,17,'DOT 4','500 ml','Motul','Ô tô','Dung dịch','Pháp','Dầu phanh tổng hợp DOT 4','Dầu phanh ô tô.'),
((SELECT id FROM categories WHERE name='Phụ kiện'),'Cảo tháo lọc dầu đa năng',99000,NULL,9,NULL,'1 chiếc','Lube Center','Xe máy, Ô tô','Phụ kiện','Việt Nam','Hỗ trợ tháo lọc dầu','Dụng cụ tháo lọc dầu khi bảo dưỡng.')
ON CONFLICT(name) DO NOTHING;
