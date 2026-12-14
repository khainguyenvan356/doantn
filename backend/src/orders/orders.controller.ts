import { BadRequestException, Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { IsArray, IsIn, IsInt, IsString, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DatabaseService } from '../database/database.service';
import { AuthGuard, AuthenticatedRequest, AdminGuard } from '../auth/auth.guard';

class OrderLineDto { @IsInt() @Min(1) productId: number; @IsInt() @Min(1) quantity: number; }
class CreateOrderDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => OrderLineDto) items: OrderLineDto[];
  @IsString() @MinLength(2) receiverName: string;
  @IsString() @MinLength(9) receiverPhone: string;
  @IsString() @MinLength(5) shippingAddress: string;
  @IsString() @IsIn(['COD', 'BANK_TRANSFER']) paymentMethod: string;
}
class CancelRequestDto { @IsString() @MinLength(3) @MaxLength(500) reason: string; }

const selectOrder = `SELECT o.id,o.order_code AS "orderCode",o.user_id AS "userId",o.order_date AS "orderDate",o.total_amount AS "totalAmount",o.status,o.cancellation_requested AS "cancellationRequested",o.cancellation_reason AS "cancellationReason",o.shipping_address AS "shippingAddress",o.payment_method AS "paymentMethod",o.receiver_name AS "receiverName",o.receiver_phone AS "receiverPhone",u.full_name AS "customerName",u.email AS "customerEmail" FROM orders o JOIN users u ON u.id=o.user_id`;

@Controller('api/orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly db: DatabaseService) {}

  @Post() async create(@Req() req: AuthenticatedRequest, @Body() body: CreateOrderDto) {
    if (!body.items?.length) throw new BadRequestException('Đơn hàng cần có ít nhất một sản phẩm.');
    const quantities = new Map<number, number>();
    for (const line of body.items) quantities.set(line.productId, (quantities.get(line.productId) || 0) + line.quantity);
    const uniqueLines = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
    return this.db.transaction(async client => {
      const ids = uniqueLines.map(line => line.productId);
      const products = await client.query('SELECT id,name,price,discount_price,stock_quantity FROM products WHERE id=ANY($1::bigint[]) AND is_active=true ORDER BY id FOR UPDATE', [ids]);
      if (products.rowCount !== uniqueLines.length) throw new BadRequestException('Có sản phẩm không còn kinh doanh.');
      const byId = new Map(products.rows.map(product => [Number(product.id), product]));
      let total = 0;
      const lineItems = uniqueLines.map(line => {
        const product = byId.get(line.productId);
        if (line.quantity > product.stock_quantity) throw new BadRequestException(`Sản phẩm ${product.name} không đủ tồn kho.`);
        const unitPrice = Number(product.discount_price || product.price);
        total += unitPrice * line.quantity;
        return { ...line, unitPrice, productName: product.name };
      });
      const order = await client.query(`INSERT INTO orders(user_id,total_amount,status,shipping_address,payment_method,receiver_name,receiver_phone) VALUES($1,$2,'Chờ xác nhận',$3,$4,$5,$6) RETURNING id,order_code AS "orderCode",total_amount AS "totalAmount",status,order_date AS "orderDate"`, [req.user.sub,total,body.shippingAddress.trim(),body.paymentMethod,body.receiverName.trim(),body.receiverPhone.trim()]);
      for (const item of lineItems) {
        await client.query('INSERT INTO order_details(order_id,product_id,quantity,unit_price,total_price) VALUES($1,$2,$3,$4,$5)', [order.rows[0].id,item.productId,item.quantity,item.unitPrice,item.unitPrice*item.quantity]);
        await client.query('UPDATE products SET stock_quantity=stock_quantity-$2,updated_at=now() WHERE id=$1', [item.productId,item.quantity]);
      }
      await client.query('DELETE FROM cart_items WHERE user_id=$1', [req.user.sub]);
      return { ...order.rows[0], items: lineItems };
    });
  }

  @Get() async mine(@Req() req: AuthenticatedRequest) {
    const result = await this.db.query(`${selectOrder} WHERE o.user_id=$1 ORDER BY o.order_date DESC`, [req.user.sub]);
    return result.rows;
  }

  @Get(':id') async one(@Req() req: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query(`${selectOrder} WHERE o.id=$1 AND (o.user_id=$2 OR $3='ADMIN')`, [id,req.user.sub,req.user.role]);
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy đơn hàng.');
    const items = await this.db.query(`SELECT od.product_id AS "productId",od.quantity,od.unit_price AS "unitPrice",od.total_price AS "totalPrice",p.name,p.image FROM order_details od LEFT JOIN products p ON p.id=od.product_id WHERE od.order_id=$1`, [id]);
    return { ...result.rows[0], items: items.rows };
  }

  @Post(':id/cancel-request') async requestCancel(@Req() req: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number, @Body() body: CancelRequestDto) {
    const reason = body.reason.trim();
    if (reason.length < 3) throw new BadRequestException('Vui lòng nhập lý do hủy ít nhất 3 ký tự.');
    const result = await this.db.query(`UPDATE orders SET cancellation_requested=true,cancellation_reason=$3,updated_at=now() WHERE id=$1 AND user_id=$2 AND status IN ('Chờ xác nhận','Đang đóng gói') AND cancellation_requested=false RETURNING id,order_code AS "orderCode",status,cancellation_requested AS "cancellationRequested"`, [id,req.user.sub,reason]);
    if (!result.rowCount) throw new BadRequestException('Đơn không tồn tại, không thuộc tài khoản hoặc đã được xử lý.');
    return result.rows[0];
  }

}
