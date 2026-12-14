import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { formatPrice } from '../data.js';
import { apiRequest, downloadOrdersCsv } from './api.js';

const number = new Intl.NumberFormat('vi-VN');
const dateLabel = date => date.slice(8) + '/' + date.slice(5, 7);
const card = 'rounded-2xl border border-gray-200 bg-white p-5';
const button = 'inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50';

function RevenueChart({ days }) {
  const peak = Math.max(1, ...days.map(day => Number(day.revenue)));
  return <section className={card}>
    <h2 className="font-bold">Doanh thu theo ngày</h2>
    <p className="mt-1 text-xs text-gray-500">Chỉ tính đơn hoàn thành, theo ngày đặt đơn.</p>
    <details className="group mt-4">
      <summary className="cursor-pointer text-sm font-semibold text-red-700">Xem số liệu từng ngày</summary>
      <div className="mt-2 max-h-56 overflow-auto"><table className="w-full text-left text-sm">
        <thead><tr><th scope="col" className="py-2">Ngày</th><th scope="col" className="py-2 text-right">Doanh thu</th></tr></thead>
        <tbody>{days.map(day => <tr key={day.date} className="border-t border-gray-100">
          <td className="py-2">{dateLabel(day.date)}</td><td className="py-2 text-right">{formatPrice(Number(day.revenue))}</td>
        </tr>)}</tbody>
      </table></div>
    </details>
    {days.some(day => Number(day.revenue) > 0) ? <div className="mt-5 overflow-x-auto pb-2">
      <div style={{ minWidth: Math.max(0, days.length * 8) }} className="flex h-40 items-end gap-px border-b border-gray-200 bg-gray-50 px-1">
        {days.map(day => <div key={day.date} title={dateLabel(day.date) + ': ' + formatPrice(Number(day.revenue))} style={{ height: Math.max(1, Number(day.revenue) / peak * 100) + '%' }} className="flex-1 rounded-t bg-red-500 hover:bg-red-800" />)}
      </div>
      <div style={{ minWidth: Math.max(0, days.length * 8) }} className="mt-1 flex justify-between text-xs text-gray-500"><span>{dateLabel(days[0].date)}</span><span>{dateLabel(days.at(-1).date)}</span></div>
    </div> : <p className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">Chưa có doanh thu trong kỳ.</p>}
  </section>;
}

export default function AdminReportsPage({ token }) {
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({});
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const current = state.days === days && state.revision === revision ? state : {};
  const { report, error } = current;

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/admin/reports/sales?days=' + days, { signal: controller.signal }, token)
      .then(report => {
        if (!Array.isArray(report?.dailyRevenue) || !Array.isArray(report.orderStatuses) || !Array.isArray(report.topProducts)) {
          throw new Error('Dữ liệu thống kê không hợp lệ.');
        }
        if (!controller.signal.aborted) setState({ days, revision, report });
      })
      .catch(err => {
        if (!controller.signal.aborted) setState({ days, revision, error: err.message });
      });
    return () => controller.abort();
  }, [days, revision, token]);

  async function exportCsv() {
    if (exporting) return;
    setExporting(true);
    setExportError('');
    try { await downloadOrdersCsv('days=' + days, token); }
    catch (err) { setExportError(err.message); }
    finally { setExporting(false); }
  }

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black text-gray-900">Thống kê bán hàng</h1>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Kỳ thống kê" value={days} onChange={event => { setDays(Number(event.target.value)); setRevision(value => value + 1); setExportError(''); }} className={button}>
          {[7, 30, 90, 365].map(period => <option key={period} value={period}>{period} ngày gần nhất</option>)}
        </select>
        <button type="button" onClick={() => setRevision(value => value + 1)} disabled={!report && !error} className={button}><RefreshCw size={15} /> Tải lại</button>
        <button type="button" onClick={exportCsv} disabled={!report || exporting} className={button}><Download size={15} /> {exporting ? 'Đang tải CSV…' : 'Xuất đơn hàng CSV'}</button>
      </div>
    </div>
    {(error || exportError) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error || exportError}</p>}
    {!report && !error && <p role="status" className="text-sm text-gray-600">Đang tải thống kê…</p>}
    {report && <>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ['Doanh thu', formatPrice(Number(report.revenue))],
          ['Tổng đơn hàng', number.format(report.totalOrders)],
          ['Đơn hoàn thành', number.format(report.completedOrders)],
          ['Sản phẩm đã bán', number.format(report.unitsSold)],
        ].map(([label, value]) => <div key={label} className={card}>
          <dt className="text-sm text-gray-600">{label}</dt><dd className="mt-2 break-words text-lg font-black text-gray-900 sm:text-2xl">{value}</dd>
        </div>)}
      </dl>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <RevenueChart days={report.dailyRevenue} />
        <section className={card}>
          <h2 className="font-bold">Trạng thái đơn hàng</h2>
          {report.orderStatuses.length === 0 ? <p className="mt-4 text-sm text-gray-600">Chưa có đơn hàng trong kỳ.</p> :
            <dl className="mt-3 divide-y divide-gray-100">{report.orderStatuses.map(item => <div key={item.status} className="flex justify-between gap-2 py-3 text-sm">
              <dt>{item.status}</dt><dd className="font-semibold">{number.format(item.count)}</dd>
            </div>)}</dl>}
        </section>
      </div>
      <section className={card}>
        <h2 className="font-bold">10 sản phẩm bán chạy</h2>
        {report.topProducts.length === 0 ? <p className="mt-4 text-sm text-gray-600">Chưa bán sản phẩm nào trong kỳ.</p> :
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[360px] text-left text-sm">
            <thead className="text-gray-600"><tr><th scope="col" className="py-2">Sản phẩm</th><th scope="col" className="px-2 py-2 text-right">Đã bán</th><th scope="col" className="py-2 text-right">Doanh thu</th></tr></thead>
            <tbody>{report.topProducts.map(product => <tr key={product.product_id ?? 'deleted'} className="border-t border-gray-100">
              <td className="py-3 font-semibold">{product.name}</td><td className="px-2 text-right">{number.format(product.quantity)}</td><td className="whitespace-nowrap text-right">{formatPrice(Number(product.revenue))}</td>
            </tr>)}</tbody>
          </table></div>}
      </section>
    </>}
  </section>;
}
