import { Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsInt, IsNumber, IsOptional, IsString, Min, MinLength, NotEquals } from 'class-validator';
import { DatabaseService } from '../database/database.service';
import { AdminGuard, AuthGuard } from '../auth/auth.guard';

class ProductDto {
  @IsString() @MinLength(2) name: string;
  @IsNumber() @Min(0.01) price: number;
  @IsOptional() @IsNumber() @Min(0) discountPrice?: number;
  @IsOptional() @IsNumber() @Min(0) stockQuantity?: number;
  @IsOptional() @IsNumber() categoryId?: number;
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() vehicleType?: string;
  @IsOptional() @IsString() kind?: string;
  @IsOptional() @IsString() viscosityGrade?: string;
  @IsOptional() @IsString() capacity?: string;
  @IsOptional() @IsString() origin?: string;
  @IsOptional() @IsString() specification?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() description?: string;
}
class CategoryDto { @IsString() @MinLength(2) name: string; @IsOptional() @IsString() description?: string; @IsOptional() @IsString() image?: string; }
class UpdateProductDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsNumber() @Min(0.01) price?: number;
  @IsOptional() @IsNumber() @Min(0) discountPrice?: number;
  @IsOptional() @IsNumber() @Min(0) stockQuantity?: number;
  @IsOptional() @IsNumber() categoryId?: number;
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() vehicleType?: string;
  @IsOptional() @IsString() kind?: string;
  @IsOptional() @IsString() viscosityGrade?: string;
  @IsOptional() @IsString() capacity?: string;
  @IsOptional() @IsString() origin?: string;
  @IsOptional() @IsString() specification?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() description?: string;
}
class UpdateCategoryDto { @IsOptional() @IsString() @MinLength(2) name?: string; @IsOptional() @IsString() description?: string; @IsOptional() @IsString() image?: string; }
class StockDto { @IsNumber() @Min(1) quantity: number; @IsOptional() @IsString() note?: string; }
class StockMovementDto { @IsInt() @NotEquals(0) quantityDelta: number; @IsString() @MinLength(2) note: string; }

const productSelect = `SELECT p.id,p.category_id AS "categoryId",p.name,p.image,p.price,p.discount_price AS "discountPrice",p.stock_quantity AS "stockQuantity",p.viscosity_grade AS "grade",p.capacity AS "volume",p.brand,p.vehicle_type AS "type",p.kind,p.origin,p.specification AS "spec",p.description,p.is_active AS "isActive",c.name AS "categoryName",p.created_at AS "createdAt" FROM products p LEFT JOIN categories c ON c.id=p.category_id`;

@Controller('api')
export class ProductsController {
  constructor(private readonly db: DatabaseService) {}

  @Get('categories') async categories() { const result = await this.db.query('SELECT id,name,description,image FROM categories WHERE is_active=true ORDER BY name'); return result.rows; }
  @Get('products') async list(@Query() query: Record<string, string>) {
    const filters: string[] = ['p.is_active=true']; const values: unknown[] = [];
    const add = (sql: string, value: string) => { values.push(value); filters.push(sql.replace('?', `$${values.length}`)); };
    if (query.q) { values.push(`%${query.q.trim()}%`); filters.push(`(p.name ILIKE $${values.length} OR p.brand ILIKE $${values.length})`); }
    if (query.brand) add('p.brand = ?', query.brand);
    if (query.grade) add('p.viscosity_grade = ?', query.grade);
    if (query.kind) add('p.kind = ?', query.kind);
    if (query.type) add('p.vehicle_type = ?', query.type);
    const result = await this.db.query(`${productSelect} WHERE ${filters.join(' AND ')} ORDER BY p.created_at DESC`, values);
    return result.rows;
  }
  @Get('products/:id') async getOne(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query(`${productSelect} WHERE p.id=$1 AND p.is_active=true`, [id]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm.');
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Post('admin/products') async create(@Body() body: ProductDto) {
    const result = await this.db.query(
      `INSERT INTO products(category_id,name,image,price,discount_price,stock_quantity,viscosity_grade,capacity,brand,vehicle_type,kind,origin,specification,description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [body.categoryId || null, body.name.trim(), body.image || null, body.price, body.discountPrice || null, body.stockQuantity || 0, body.viscosityGrade || null, body.capacity || null, body.brand || null, body.vehicleType || null, body.kind || 'Dầu nhớt', body.origin || null, body.specification || null, body.description || null],
    );
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Patch('admin/products/:id') async update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateProductDto) {
    const fields: Record<string, keyof UpdateProductDto> = { category_id: 'categoryId', name: 'name', image: 'image', price: 'price', discount_price: 'discountPrice', stock_quantity: 'stockQuantity', viscosity_grade: 'viscosityGrade', capacity: 'capacity', brand: 'brand', vehicle_type: 'vehicleType', kind: 'kind', origin: 'origin', specification: 'specification', description: 'description' };
    const values: unknown[] = []; const sets: string[] = [];
    for (const [column,key] of Object.entries(fields)) if (body[key] !== undefined) { values.push(body[key]); sets.push(`${column}=$${values.length}`); }
    if (!sets.length) return this.getOne(id);
    values.push(id);
    const result = await this.db.query(`UPDATE products SET ${sets.join(',')},updated_at=now() WHERE id=$${values.length} AND is_active=true RETURNING *`, values);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm.');
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Delete('admin/products/:id') async archive(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query('UPDATE products SET is_active=false,updated_at=now() WHERE id=$1 AND is_active=true RETURNING id', [id]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm.');
    return { success: true, id };
  }
  @UseGuards(AuthGuard, AdminGuard) @Post('admin/products/:id/stock') async adjustStock(@Param('id', ParseIntPipe) id: number, @Body() body: StockDto) {
    return this.db.transaction(async client => {
      const product = await client.query('UPDATE products SET stock_quantity=stock_quantity+$2,updated_at=now() WHERE id=$1 AND is_active=true RETURNING id,stock_quantity', [id, body.quantity]);
      if (!product.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm.');
      await client.query('INSERT INTO stock_movements(product_id,quantity_delta,note) VALUES($1,$2,$3)', [id, body.quantity, body.note || 'Nhập hàng']);
      return product.rows[0];
    });
  }
  @UseGuards(AuthGuard, AdminGuard) @Post('admin/products/:id/stock-movements') async moveStock(@Param('id', ParseIntPipe) id: number, @Body() body: StockMovementDto) {
    return this.db.transaction(async client => {
      const product = await client.query('UPDATE products SET stock_quantity=stock_quantity+$2,updated_at=now() WHERE id=$1 AND is_active=true AND stock_quantity+$2>=0 RETURNING id,stock_quantity', [id, body.quantityDelta]);
      if (!product.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm hoặc tồn kho không đủ để xuất.');
      await client.query('INSERT INTO stock_movements(product_id,quantity_delta,note) VALUES($1,$2,$3)', [id, body.quantityDelta, body.note.trim()]);
      return product.rows[0];
    });
  }
  @UseGuards(AuthGuard, AdminGuard) @Get('admin/categories') async categoriesAdmin() { const result = await this.db.query('SELECT id,name,description,image,is_active AS "isActive" FROM categories ORDER BY name'); return result.rows; }
  @UseGuards(AuthGuard, AdminGuard) @Get('admin/products/:id/stock-movements') async stockMovements(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query('SELECT id,quantity_delta AS "quantityDelta",note,order_id AS "orderId",created_at AS "createdAt" FROM stock_movements WHERE product_id=$1 ORDER BY created_at DESC LIMIT 100', [id]);
    return result.rows;
  }
  @UseGuards(AuthGuard, AdminGuard) @Post('admin/categories') async addCategory(@Body() body: CategoryDto) {
    const result = await this.db.query('INSERT INTO categories(name,description,image) VALUES($1,$2,$3) RETURNING *', [body.name.trim(), body.description || null, body.image || null]);
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Patch('admin/categories/:id') async updateCategory(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateCategoryDto) {
    const result = await this.db.query('UPDATE categories SET name=COALESCE($2,name),description=COALESCE($3,description),image=COALESCE($4,image),updated_at=now() WHERE id=$1 RETURNING *', [id, body.name?.trim(), body.description, body.image]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy danh mục.');
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Delete('admin/categories/:id') async archiveCategory(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query('UPDATE categories SET is_active=false,updated_at=now() WHERE id=$1 AND is_active=true RETURNING id', [id]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy danh mục.');
    return { success: true, id };
  }
}
