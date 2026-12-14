import { Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsInt, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DatabaseService } from '../database/database.service';
import { AuthGuard, AuthenticatedRequest } from '../auth/auth.guard';

class CartItemDto { @IsInt() @Min(1) productId: number; @IsInt() @Min(1) quantity: number; }
class QuantityDto { @IsInt() @Min(1) quantity: number; }
class MergeCartDto {
  @IsArray() @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => CartItemDto)
  items: CartItemDto[];
}

const selectCart = `SELECT ci.product_id AS "productId",ci.quantity,p.name,p.image,p.brand,p.price,
  p.discount_price AS "discountPrice",p.stock_quantity AS "stockQuantity",p.viscosity_grade AS grade,p.capacity AS volume
  FROM cart_items ci JOIN products p ON p.id=ci.product_id
  WHERE ci.user_id=$1 AND p.is_active=true ORDER BY ci.created_at,ci.id`;

@Controller('api/cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly db: DatabaseService) {}

  @Get() async get(@Req() req: AuthenticatedRequest) {
    const result = await this.db.query(selectCart, [req.user.sub]);
    return result.rows;
  }

  // Keep the larger quantity for shared items so replaying a guest merge cannot add duplicates.
  @Post('merge') async merge(@Req() req: AuthenticatedRequest, @Body() body: MergeCartDto) {
    return this.db.transaction(async client => {
      const items = new Map<number, number>();
      for (const { productId, quantity } of body.items) {
        items.set(productId, Math.max(items.get(productId) ?? 0, quantity));
      }
      const values = [req.user.sub, [...items.keys()], [...items.values()]];
      await client.query(
        `INSERT INTO cart_items(user_id,product_id,quantity)
         SELECT $1,p.id,LEAST(p.stock_quantity,guest.quantity)
         FROM unnest($2::bigint[], $3::integer[]) AS guest(product_id,quantity)
         JOIN products p ON p.id=guest.product_id
         WHERE p.is_active=true AND p.stock_quantity>0
         ORDER BY p.id
         ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=EXCLUDED.quantity,updated_at=now()
         WHERE cart_items.quantity < EXCLUDED.quantity`, values,
      );
      const result = await client.query(selectCart, [req.user.sub]);
      return result.rows;
    });
  }

  @Post('items') async add(@Req() req: AuthenticatedRequest, @Body() body: CartItemDto) {
    return this.db.transaction(async client => {
      const product = await client.query('SELECT id,stock_quantity FROM products WHERE id=$1 AND is_active=true FOR UPDATE', [body.productId]);
      if (!product.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm.');
      if (body.quantity > product.rows[0].stock_quantity) throw new BadRequestException('Số lượng vượt quá tồn kho.');
      const result = await client.query(
        `INSERT INTO cart_items(user_id,product_id,quantity) VALUES($1,$2,$3)
         ON CONFLICT(user_id,product_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity,updated_at=now()
         WHERE cart_items.quantity+EXCLUDED.quantity <= $4 RETURNING *`,
        [req.user.sub, body.productId, body.quantity, product.rows[0].stock_quantity],
      );
      if (!result.rowCount) throw new BadRequestException('Số lượng vượt quá tồn kho.');
      return result.rows[0];
    });
  }

  @Patch('items/:productId') async update(@Req() req: AuthenticatedRequest, @Param('productId', ParseIntPipe) productId: number, @Body() body: QuantityDto) {
    const result = await this.db.query(`UPDATE cart_items ci SET quantity=$3,updated_at=now() FROM products p WHERE ci.user_id=$1 AND ci.product_id=$2 AND p.id=ci.product_id AND p.is_active=true AND p.stock_quantity >= $3 RETURNING ci.*`, [req.user.sub, productId, body.quantity]);
    if (!result.rowCount) throw new BadRequestException('Không tìm thấy dòng giỏ hàng hoặc số lượng vượt tồn kho.');
    return result.rows[0];
  }

  @Delete('items/:productId') async remove(@Req() req: AuthenticatedRequest, @Param('productId', ParseIntPipe) productId: number) {
    const result = await this.db.query('DELETE FROM cart_items WHERE user_id=$1 AND product_id=$2 RETURNING product_id', [req.user.sub, productId]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ.');
    return { success: true };
  }
}
