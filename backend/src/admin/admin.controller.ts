import { BadRequestException, Body, Controller, Delete, Get, Header, NotFoundException, Param, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsString } from 'class-validator';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard, AdminGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
class StatusDto { @IsString() @IsIn(['Chờ xác nhận','Đang đóng gói','Đang giao','Hoàn thành','Đã hủy']) status: string; }

const orderFilters = `
  ($1 = '' OR o.order_code ILIKE $2 OR u.full_name ILIKE $2 OR u.email ILIKE $2
    OR u.phone ILIKE $2 OR o.receiver_phone ILIKE $2)
  AND ($3 = '' OR o.status = $3)
  AND (NOT $4::boolean OR (o.cancellation_requested AND o.status IN ('Chờ xác nhận','Đang đóng gói')))
`;
const filterParams = (search: string, status: string, pending: string) => [search.trim(), `%${search.trim()}%`, status, pending === 'true'];

@Controller('api/admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly db: DatabaseService) {}

  @Get('orders') async orders(@Query('q') search = '', @Query('status') status = '', @Query('pending') pending = '', @Query('page') page?: string) {
    const statuses = ['Chờ xác nhận','Đang đóng gói','Đang giao','Hoàn thành','Đã hủy'];
    const validStatus = statuses.includes(status) ? status : '';
    const pageNumber = Number(page ?? 1);
    if (!Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > 1_000_000) throw new BadRequestException('Số trang không hợp lệ.');
    const pageSize = page === undefined ? 200 : 15;
    const params = filterParams(search, validStatus, pending);
    const from = `FROM orders o JOIN users u ON u.id=o.user_id WHERE ${orderFilters}`;
    const result = await this.db.query(
      `SELECT o.id,o.order_code AS "orderCode",o.user_id AS "userId",o.order_date AS "orderDate",o.total_amount AS "totalAmount",o.status,o.cancellation_requested AS "cancellationRequested",o.cancellation_reason AS "cancellationReason",o.shipping_address AS "shippingAddress",o.payment_method AS "paymentMethod",o.receiver_name AS "receiverName",o.receiver_phone AS "receiverPhone",u.full_name AS "customerName",u.email AS "customerEmail"
       ${from} ORDER BY o.order_date DESC, o.id DESC LIMIT $5 OFFSET $6`,
      [...params, pageSize, (pageNumber - 1) * pageSize],
    );
    if (page === undefined) return result.rows;
    const count = await this.db.query(`SELECT COUNT(*)::int AS total ${from}`, params);
    return { orders: result.rows, total: count.rows[0].total, pageSize };
  }

  @Patch('orders/:id/reject-cancellation') async rejectCancellation(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query(
      `UPDATE orders SET cancellation_requested=false,cancellation_reason=NULL,updated_at=now()
       WHERE id=$1 AND cancellation_requested AND status IN ('Chờ xác nhận','Đang đóng gói')
       RETURNING id,status`, [id],
    );
    if (!result.rowCount) throw new BadRequestException('Đơn không còn yêu cầu hủy đang chờ.');
    return result.rows[0];
  }

  @Patch('orders/:id/status') async updateOrderStatus(@Param('id', ParseIntPipe) id: number, @Body() body: StatusDto) {
    return this.db.transaction(async client => {
      const current = await client.query('SELECT status,cancellation_requested FROM orders WHERE id=$1 FOR UPDATE', [id]);
      if (!current.rowCount) throw new NotFoundException('Không tìm thấy đơn hàng.');
      if (current.rows[0].status === 'Đã hủy' || current.rows[0].status === 'Hoàn thành') throw new BadRequestException('Đơn đã kết thúc, không thể đổi trạng thái.');
      const transitions: Record<string, string[]> = {
        'Chờ xác nhận': ['Đang đóng gói', 'Đã hủy'],
        'Đang đóng gói': ['Đang giao', 'Đã hủy'],
        'Đang giao': ['Hoàn thành'],
      };
      if (!transitions[current.rows[0].status]?.includes(body.status)) throw new BadRequestException('Trạng thái mới không hợp lệ theo tiến trình đơn hàng.');
      const cancellationRequested = current.rows[0].cancellation_requested;
      if (body.status === 'Đã hủy' && !cancellationRequested) {
        throw new BadRequestException('Đơn hàng chưa có yêu cầu hủy từ khách.');
      }
      if (body.status !== 'Đã hủy' && cancellationRequested) {
        throw new BadRequestException('Đơn đang chờ xác nhận hủy.');
      }
      if (body.status === 'Đã hủy') {
        const lines = await client.query('SELECT product_id,quantity FROM order_details WHERE order_id=$1 AND product_id IS NOT NULL ORDER BY product_id', [id]);
        for (const line of lines.rows) {
          await client.query('UPDATE products SET stock_quantity=stock_quantity+$2,updated_at=now() WHERE id=$1', [line.product_id,line.quantity]);
        }
      }
      const updated = await client.query(
        `UPDATE orders SET status=$2,cancellation_requested=false,updated_at=now()
         WHERE id=$1 RETURNING id,order_code AS "orderCode",status,cancellation_requested AS "cancellationRequested"`,
        [id,body.status],
      );
      return updated.rows[0];
    });
  }

  @Get('customers') async customers(@Query('q') search = '') {
    const result = await this.db.query(`SELECT u.id,u.full_name AS "fullName",u.email,u.phone,u.address,u.created_at AS "createdAt",COUNT(o.id)::int AS "orderCount",COALESCE(SUM(o.total_amount) FILTER (WHERE o.status='Hoàn thành'),0)::numeric AS "totalSpent" FROM users u LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='CUSTOMER' AND u.is_active=true AND ($1='' OR u.full_name ILIKE $2 OR u.email ILIKE $2 OR u.phone ILIKE $2) GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`, [search.trim(),`%${search.trim()}%`]);
    return result.rows;
  }

  @Delete('customers/:id') async removeCustomer(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.query(
      `UPDATE users SET is_active=false,updated_at=now()
       WHERE id=$1 AND role='CUSTOMER' RETURNING id`,
      [id],
    );
    if (!result.rowCount) throw new NotFoundException('Không tìm thấy khách hàng.');
    return { success: true, id: result.rows[0].id };
  }

  @Get('customers/:id')
  async customerDetails(@Param('id', ParseIntPipe) id: number) {
    const profile = await this.db.query(
      `SELECT id, full_name AS "fullName", email, phone, address,
              created_at AS "createdAt", is_active AS "isActive"
       FROM users WHERE id=$1 AND role='CUSTOMER'`, [id],
    );
    if (!profile.rowCount) throw new NotFoundException('Không tìm thấy khách hàng.');

    const history = await this.db.query(
      `SELECT id, order_code AS "orderCode", order_date AS "orderDate",
              total_amount AS "totalAmount", status, cancellation_requested AS "cancellationRequested"
       FROM orders WHERE user_id=$1 ORDER BY order_date DESC, id DESC`, [id],
    );
    return { customer: profile.rows[0], orders: history.rows };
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

  @Get('reports/sales')
  async salesReport(@Query('days') days = '30') {
    const rangeDays = [7, 30, 90, 365].includes(Number(days)) ? Number(days) : 30;
    const result = await this.db.query(
      `WITH bounds AS (
         SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today
       ), period AS (
         SELECT o.id, o.status, o.total_amount, (o.order_date AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
         FROM orders o CROSS JOIN bounds b
         WHERE o.order_date >= ((b.today - ($1::int - 1))::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
           AND o.order_date < ((b.today + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
       ), daily AS (
         SELECT day, SUM(total_amount) AS revenue FROM period WHERE status='Hoàn thành' GROUP BY day
       ), sold AS (
         SELECT d.product_id, COALESCE(p.name,'Sản phẩm đã xóa') AS name,
                SUM(d.quantity) AS quantity, SUM(d.total_price) AS revenue
         FROM order_details d JOIN period o ON o.id=d.order_id AND o.status='Hoàn thành'
         LEFT JOIN products p ON p.id=d.product_id
         GROUP BY d.product_id,p.name
       )
       SELECT
         (SELECT COUNT(*)::int FROM period) AS "totalOrders",
         (SELECT COUNT(*)::int FROM period WHERE status='Hoàn thành') AS "completedOrders",
         (SELECT COALESCE(SUM(revenue),0) FROM daily) AS revenue,
         (SELECT COALESCE(SUM(quantity),0) FROM sold) AS "unitsSold",
         (SELECT COALESCE(json_agg(s ORDER BY s.status),'[]'::json)
          FROM (SELECT status,COUNT(*)::int AS count FROM period GROUP BY status) s) AS "orderStatuses",
         (SELECT json_agg(json_build_object('date',to_char(b.today-g.n,'YYYY-MM-DD'),'revenue',COALESCE(d.revenue,0)) ORDER BY g.n DESC)
          FROM bounds b CROSS JOIN generate_series(0,$1::int-1) AS g(n)
          LEFT JOIN daily d ON d.day=b.today-g.n) AS "dailyRevenue",
         (SELECT COALESCE(json_agg(s ORDER BY s.quantity DESC,s.revenue DESC,s.product_id),'[]'::json)
          FROM (SELECT * FROM sold ORDER BY quantity DESC,revenue DESC,product_id LIMIT 10) s) AS "topProducts"`,
      [rangeDays],
    );
    return { rangeDays, ...result.rows[0] };
  }

  @Get('reports/orders.csv') @Header('Content-Type', 'text/csv; charset=utf-8') @Header('Content-Disposition', 'attachment; filename="lube-center-orders.csv"')
  async exportOrders(@Query('days') days = '30', @Query('q') search = '', @Query('status') status = '', @Query('pending') pending = '') {
    const rangeDays = [7,30,90,365].includes(Number(days)) ? Number(days) : 30;
    const result = await this.db.query(
      `SELECT o.order_code,o.receiver_name,o.receiver_phone,o.shipping_address,o.total_amount,o.status,o.order_date
       FROM orders o JOIN users u ON u.id=o.user_id
       WHERE ${orderFilters} AND ($5::int IS NULL OR (
         o.order_date >= (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - ($5::int - 1))::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
         AND o.order_date < (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
       ))
       ORDER BY o.order_date DESC, o.id DESC`, [...filterParams(search, status, pending), days === 'all' ? null : rangeDays],
    );
    const quote = (value: unknown) => `"${String(value ?? '').replace(/^(?=\s*[=+@-]|[\t\r\n])/, "'").replaceAll('"','""')}"`;
    const rows = [['Mã đơn','Người nhận','Số điện thoại','Địa chỉ','Tổng tiền','Trạng thái','Ngày đặt'], ...result.rows.map(row => [row.order_code,row.receiver_name,row.receiver_phone,row.shipping_address,row.total_amount,row.status,row.order_date])];
    return `\uFEFF${rows.map(row => row.map(quote).join(',')).join('\r\n')}`;
  }
}

