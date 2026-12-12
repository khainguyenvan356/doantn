import { BadRequestException, Body, Controller, Get, Header, NotFoundException, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsString } from 'class-validator';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard, AdminGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
class StatusDto { @IsString() @IsIn(['Chờ xác nhận','Đang đóng gói','Đang giao','Hoàn thành','Đã hủy']) status: string; }

@Controller('api/admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly db: DatabaseService) {}

  @Get('orders') async orders(@Query('q') search = '', @Query('status') status = '') {
    const statuses = ['Chờ xác nhận','Đang đóng gói','Đang giao','Hoàn thành','Đã hủy'];
    const validStatus = statuses.includes(status) ? status : '';
    const result = await this.db.query(`SELECT o.id,o.order_code AS "orderCode",o.user_id AS "userId",o.order_date AS "orderDate",o.total_amount AS "totalAmount",o.status,o.cancellation_requested AS "cancellationRequested",o.cancellation_reason AS "cancellationReason",o.shipping_address AS "shippingAddress",o.payment_method AS "paymentMethod",o.receiver_name AS "receiverName",o.receiver_phone AS "receiverPhone",u.full_name AS "customerName",u.email AS "customerEmail" FROM orders o JOIN users u ON u.id=o.user_id WHERE ($1='' OR o.order_code ILIKE $2 OR u.full_name ILIKE $2 OR u.phone ILIKE $2) AND ($3='' OR o.status=$3) ORDER BY o.order_date DESC LIMIT 200`, [search.trim(),`%${search.trim()}%`,validStatus]);
    return result.rows;
  }

  @Patch('orders/:id/status') async updateOrderStatus(@Param('id', ParseIntPipe) id: number, @Body() body: StatusDto) {
    return this.db.transaction(async client => {
      const current = await client.query('SELECT id,status FROM orders WHERE id=$1 FOR UPDATE', [id]);
      if (!current.rowCount) throw new NotFoundException('Không tìm thấy đơn hàng.');
      if (current.rows[0].status === 'Đã hủy' || current.rows[0].status === 'Hoàn thành') throw new BadRequestException('Đơn đã kết thúc, không thể đổi trạng thái.');
      const transitions: Record<string, string[]> = {
        'Chờ xác nhận': ['Đang đóng gói', 'Đã hủy'],
        'Đang đóng gói': ['Đang giao', 'Đã hủy'],
        'Đang giao': ['Hoàn thành'],
      };
      if (!transitions[current.rows[0].status]?.includes(body.status)) throw new BadRequestException('Trạng thái mới không hợp lệ theo tiến trình đơn hàng.');
      if (body.status === 'Đã hủy') {
        const lines = await client.query('SELECT product_id,quantity FROM order_details WHERE order_id=$1', [id]);
        for (const line of lines.rows) {
          await client.query('UPDATE products SET stock_quantity=stock_quantity+$2,updated_at=now() WHERE id=$1', [line.product_id,line.quantity]);
          await client.query('INSERT INTO stock_movements(product_id,quantity_delta,note,order_id) VALUES($1,$2,$3,$4)', [line.product_id,line.quantity,'Hoàn kho do hủy đơn',id]);
        }
      }
      const updated = await client.query(`UPDATE orders SET status=$2,updated_at=now() WHERE id=$1 RETURNING id,order_code AS "orderCode",status`, [id,body.status]);
      return updated.rows[0];
    });
  }

  @Get('customers') async customers(@Query('q') search = '') {
    const result = await this.db.query(`SELECT u.id,u.full_name AS "fullName",u.email,u.phone,u.address,u.created_at AS "createdAt",COUNT(o.id)::int AS "orderCount",COALESCE(SUM(o.total_amount) FILTER (WHERE o.status='Hoàn thành'),0)::numeric AS "totalSpent" FROM users u LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='CUSTOMER' AND ($1='' OR u.full_name ILIKE $2 OR u.email ILIKE $2 OR u.phone ILIKE $2) GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`, [search.trim(),`%${search.trim()}%`]);
    return result.rows;
  }

  @Get('dashboard') async dashboard(@Query('days') days = '30') {
    const rangeDays = [7, 30, 90, 365].includes(Number(days)) ? Number(days) : 30;
    const [sales, stock, lowStock, orders, revenue] = await Promise.all([
      this.db.query(`SELECT COALESCE(SUM(total_amount),0)::numeric AS revenue,COUNT(*)::int AS completed_orders FROM orders WHERE order_date >= now()-($1::int * interval '1 day') AND status='Hoàn thành'`, [rangeDays]),
      this.db.query(`SELECT COALESCE(SUM(stock_quantity),0)::int AS total_units FROM products WHERE is_active=true`),
      this.db.query(`SELECT id,name,brand,stock_quantity AS "stockQuantity" FROM products WHERE is_active=true AND stock_quantity<=10 ORDER BY stock_quantity ASC LIMIT 20`),
      this.db.query(`SELECT status,COUNT(*)::int AS count FROM orders WHERE order_date >= date_trunc('month',now()) GROUP BY status`),
      this.db.query(`SELECT to_char(day,'YYYY-MM-DD') AS date,COALESCE(SUM(o.total_amount),0)::numeric AS revenue FROM generate_series(current_date::timestamp-($1::int-1)*interval '1 day',current_date::timestamp,interval '1 day') AS day LEFT JOIN orders o ON o.order_date::date=day::date AND o.status='Hoàn thành' GROUP BY day ORDER BY day`, [rangeDays]),
    ]);
    return { rangeDays, sales: sales.rows[0], inventory: { ...stock.rows[0], lowStockCount: lowStock.rowCount }, lowStockProducts: lowStock.rows, orderStatuses: orders.rows, dailyRevenue: revenue.rows };
  }

  @Get('reports/orders.csv') @Header('Content-Type', 'text/csv; charset=utf-8') @Header('Content-Disposition', 'attachment; filename="lube-center-orders.csv"')
  async exportOrders(@Query('days') days = '30') {
    const rangeDays = [7,30,90,365].includes(Number(days)) ? Number(days) : 30;
    const result = await this.db.query(`SELECT order_code,receiver_name,receiver_phone,shipping_address,total_amount,status,order_date FROM orders WHERE order_date>=now()-($1::int*interval '1 day') ORDER BY order_date DESC`, [rangeDays]);
    const quote = (value: unknown) => `"${String(value ?? '').replace(/^([=+@-])/, "'$1").replaceAll('"','""')}"`;
    const rows = [['Mã đơn','Người nhận','Số điện thoại','Địa chỉ','Tổng tiền','Trạng thái','Ngày đặt'], ...result.rows.map(row => [row.order_code,row.receiver_name,row.receiver_phone,row.shipping_address,row.total_amount,row.status,row.order_date])];
    return `\uFEFF${rows.map(row => row.map(quote).join(',')).join('\r\n')}`;
  }
}

