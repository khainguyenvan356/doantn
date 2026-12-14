import { BadRequestException, Body, ConflictException, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength, NotEquals } from 'class-validator';
import { DatabaseService } from '../database/database.service';
import { AdminGuard, AuthGuard } from '../auth/auth.guard';

class ProductDto {
  @IsString() @MinLength(2) name: string;
  @Type(() => Number) @IsNumber() @Min(0.01) price: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) discountPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stockQuantity?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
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
const trimCategoryName = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;
class CategoryDto {
  @Transform(trimCategoryName) @IsString() @MinLength(2) @MaxLength(120) name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() image?: string;
}
class UpdateProductDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0.01) price?: number;
  @IsOptional() @Transform(({ value }) => value === '' ? null : value === null ? null : Number(value))
  @IsNumber() @Min(0.01) discountPrice?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) stockQuantity?: number;
  @IsOptional() @Transform(({ value }) => value === '' ? null : value === null ? null : Number(value))
  @IsInt() @Min(1) categoryId?: number | null;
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
class UpdateCategoryDto {
  @IsOptional() @Transform(trimCategoryName) @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
class StockDto { @IsInt() @Min(1) quantity: number; @IsOptional() @IsString() note?: string; }
class StockAdjustmentDto { @IsInt() @NotEquals(0) quantityDelta: number; @IsOptional() @IsString() note?: string; }

const productSelect = `SELECT p.id,p.category_id AS "categoryId",p.name,p.image,p.price,p.discount_price AS "discountPrice",p.stock_quantity AS "stockQuantity",p.viscosity_grade AS "grade",p.capacity AS "volume",p.brand,p.vehicle_type AS "type",p.kind,p.origin,p.specification AS "spec",p.description,p.is_active AS "isActive",c.name AS "categoryName",p.created_at AS "createdAt" FROM products p LEFT JOIN categories c ON c.id=p.category_id`;

function uploadedImage(buffer: Buffer) {
  const signature = buffer.subarray(0, 8).toString('hex');
  let mime: string;
  if (signature.startsWith('ffd8ff')) mime = 'image/jpeg';
  else if (signature === '89504e470d0a1a0a') mime = 'image/png';
  else if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') mime = 'image/webp';
  else throw new BadRequestException('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');

  return `data:${mime};base64,${buffer.toString('base64')}`;
}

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
  @UseGuards(AuthGuard, AdminGuard)
  @UseInterceptors(FileInterceptor('imageFile', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @Post('admin/products')
  async create(@Body() body: ProductDto, @UploadedFile() file?: { buffer: Buffer }) {
    if (file && body.image) throw new BadRequestException('Chỉ chọn một nguồn ảnh: URL hoặc tệp tải lên.');
    const image = file ? uploadedImage(file.buffer) : body.image || null;
    const result = await this.db.query(
      `INSERT INTO products(category_id,name,image,price,discount_price,stock_quantity,viscosity_grade,capacity,brand,vehicle_type,kind,origin,specification,description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [body.categoryId || null, body.name.trim(), image, body.price, body.discountPrice || null, body.stockQuantity || 0, body.viscosityGrade || null, body.capacity || null, body.brand || null, body.vehicleType || null, body.kind || 'Dầu nhớt', body.origin || null, body.specification || null, body.description || null],
    );
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard)
  @UseInterceptors(FileInterceptor('imageFile', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @Patch('admin/products/:id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateProductDto, @UploadedFile() file?: { buffer: Buffer }) {
    if (file && body.image !== undefined) throw new BadRequestException('Chỉ chọn một nguồn ảnh.');
    if (file) body.image = uploadedImage(file.buffer);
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
    return this.changeStock(id, body.quantity);
  }
  @UseGuards(AuthGuard, AdminGuard) @Post(['admin/products/:id/stock-adjustments', 'admin/products/:id/stock-movements'])
  async changeStockBy(@Param('id', ParseIntPipe) id: number, @Body() body: StockAdjustmentDto) {
    return this.changeStock(id, body.quantityDelta);
  }
  private async changeStock(id: number, quantityDelta: number) {
    const result = await this.db.query(
      'UPDATE products SET stock_quantity=stock_quantity+$2,updated_at=now() WHERE id=$1 AND is_active=true AND stock_quantity+$2>=0 RETURNING id,stock_quantity',
      [id, quantityDelta],
    );
    if (!result.rowCount) throw new NotFoundException(quantityDelta > 0 ? 'Không tìm thấy sản phẩm.' : 'Không tìm thấy sản phẩm hoặc tồn kho không đủ để xuất.');
    return result.rows[0];
  }
  @UseGuards(AuthGuard, AdminGuard) @Get('admin/categories') async categoriesAdmin() { const result = await this.db.query('SELECT id,name,description,image,is_active AS "isActive" FROM categories ORDER BY name'); return result.rows; }
  @UseGuards(AuthGuard, AdminGuard) @Post('admin/categories') async addCategory(@Body() body: CategoryDto) {
    return this.saveCategory('INSERT INTO categories(name,description,image) VALUES($1,$2,$3) RETURNING *',
      [body.name, body.description?.trim() || null, body.image?.trim() || null]);
  }
  @UseGuards(AuthGuard, AdminGuard) @Patch('admin/categories/:id') async updateCategory(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateCategoryDto) {
    return this.saveCategory(
      `UPDATE categories SET name=COALESCE($2,name),
       description=CASE WHEN $3::text IS NULL THEN description ELSE NULLIF($3,'') END,
       image=CASE WHEN $4::text IS NULL THEN image ELSE NULLIF($4,'') END,
       is_active=COALESCE($5,is_active),updated_at=now() WHERE id=$1 RETURNING *`,
      [id, body.name, body.description?.trim(), body.image?.trim(), body.isActive],
    );
  }
  private async saveCategory(sql: string, values: unknown[]) {
    try {
      const result = await this.db.query(sql, values);
      if (!result.rowCount) throw new NotFoundException('Không tìm thấy danh mục.');
      return result.rows[0];
    } catch (error) {
      if ((error as { code?: string }).code === '23505') throw new ConflictException('Tên danh mục đã tồn tại.');
      throw error;
    }
  }
  @UseGuards(AuthGuard, AdminGuard) @Delete('admin/categories/:id') async deleteCategory(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query('DELETE FROM categories WHERE id=$1 RETURNING id', [id]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy danh mục.');
    return { success: true, id };
  }
}
