import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { formatPrice } from '../data.js';
import CustomerOrderDetails from '../pages/CustomerOrderDetails.jsx';
import { apiRequest, downloadOrdersCsv } from './api.js';

const nextStep = {
  'Chờ xác nhận': ['Đang đóng gói', 'Xác nhận đơn'],
  'Đang đóng gói': ['Đang giao', 'Bắt đầu giao'],
  'Đang giao': ['Hoàn thành', 'Hoàn tất đơn'],
};
const statusColors = {
  'Chờ xác nhận': 'bg-amber-50 text-amber-800',
  'Đang đóng gói': 'bg-indigo-50 text-indigo-800',
  'Đang giao': 'bg-blue-50 text-blue-800',
  'Hoàn thành': 'bg-emerald-50 text-emerald-800',
  'Đã hủy': 'bg-gray-100 text-gray-700',
};
const button = 'inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50';
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export default function AdminOrdersPage({ token }) {
  const [result, setResult] = useState({ orders: [], total: 0, pageSize: 15 });
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ q: '', status: '', pending: false, page: 1 });
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [busy, setBusy] = useState(false);

  const query = new URLSearchParams({ q: filters.q, status: filters.status, pending: String(filters.pending) }).toString();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    apiRequest(`/admin/orders?${query}&page=${filters.page}`, { signal: controller.signal }, token)
      .then(data => {
        if (!Array.isArray(data?.orders)) throw new Error('Dữ liệu đơn hàng không hợp lệ.');
        if (controller.signal.aborted) return;
        const last = Math.max(1, Math.ceil(data.total / data.pageSize));
        if (filters.page > last) {
          setFilters(current => ({ ...current, page: last }));
          return;
        }
        setResult(data);
      })
      .catch(err => { if (!controller.signal.aborted) setLoadError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, query, filters.page, revision]);

  function changeFilters(update) {
    setLoading(true);
    setExpanded(null);
    setConfirmation(null);
    setFilters(current => ({ ...current, page: 1, ...update }));
    setRevision(value => value + 1);
  }

  async function updateOrder(order) {
    if (busy || !confirmation) return;
    const { status, reject, label } = confirmation;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await apiRequest(`/admin/orders/${encodeURIComponent(order.id)}/${reject ? 'reject-cancellation' : 'status'}`, {
        method: 'PATCH',
        ...(reject ? {} : { body: JSON.stringify({ status }) }),
      }, token);
      setNotice(`${label} thành công: ${order.orderCode}.`);
      setConfirmation(null);
      setLoading(true);
      setRevision(value => value + 1);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function exportCsv() {
    setBusy(true);
    setActionError('');
    try {
      await downloadOrdersCsv(`${query}&days=all`, token);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black text-gray-900">Đơn hàng</h1>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || loading} onClick={() => setRevision(value => value + 1)} className={button}><RefreshCw size={15} /> Tải lại</button>
        <button type="button" disabled={busy || loading || !!loadError || result.total === 0} onClick={exportCsv} className={button}><Download size={15} /> Xuất CSV</button>
      </div>
    </div>

    <form className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4" onSubmit={event => { event.preventDefault(); changeFilters({ q: search.trim() }); }}>
      <input aria-label="Tìm đơn hàng" value={search} onChange={event => setSearch(event.target.value)} maxLength={120} placeholder="Mã đơn, tên, email hoặc SĐT" className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm sm:min-w-56" />
      <button disabled={busy} className={button}>Tìm</button>
      <select aria-label="Lọc trạng thái" value={filters.status} onChange={event => changeFilters({ status: event.target.value })} disabled={busy} className="rounded-lg border border-gray-200 px-3 py-2 text-sm">
        <option value="">Tất cả trạng thái</option>
        {Object.keys(statusColors).map(status => <option key={status}>{status}</option>)}
      </select>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={filters.pending} disabled={busy} onChange={event => changeFilters({ pending: event.target.checked })} className="accent-red-600" />
        Chờ xác nhận hủy
      </label>
    </form>

    {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    {actionError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
    {loadError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}
    {loading && <p role="status" className="mt-4 text-sm text-gray-500">Đang tải đơn hàng…</p>}
    {!loading && !loadError && result.orders.length === 0 && <p className="mt-5 rounded-xl bg-white p-6 text-sm text-gray-500">Không có đơn hàng phù hợp.</p>}
    {!loading && !loadError && result.orders.length > 0 && <>
      <p className="mt-5 text-sm text-gray-600">{result.total} đơn hàng</p>
      <ul className="mt-3 space-y-3">
        {result.orders.map(order => {
          const pending = order.cancellationRequested && ['Chờ xác nhận', 'Đang đóng gói'].includes(order.status);
          const step = !pending && nextStep[order.status];
          return <li key={order.id} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900">{order.orderCode}</h2>
                <p className="mt-1 break-words text-sm text-gray-600">{order.customerName} · {dateTime.format(new Date(order.orderDate))}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span className={`rounded-full px-2.5 py-1 text-xs ${statusColors[order.status] || 'bg-gray-100'}`}>{order.status}</span>
                <span>{formatPrice(Number(order.totalAmount))}</span>
              </div>
            </div>
            {pending && <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-semibold">Chờ xác nhận hủy</p>
              <p className="mt-1 break-words">Lý do: {order.cancellationReason || '—'}</p>
            </div>}
            {order.status === 'Đã hủy' && order.cancellationReason && <p className="mt-3 break-words text-sm text-gray-600">Lý do hủy: {order.cancellationReason}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" aria-expanded={expanded === order.id} onClick={() => setExpanded(current => current === order.id ? null : order.id)} className={button}>{expanded === order.id ? 'Ẩn chi tiết' : 'Xem chi tiết'}</button>
              {step && <button type="button" disabled={busy} onClick={() => setConfirmation({ id: order.id, status: step[0], label: step[1] })} className={button}>{step[1]}</button>}
              {pending && <>
                <button type="button" disabled={busy} onClick={() => setConfirmation({ id: order.id, status: 'Đã hủy', label: 'Xác nhận hủy đơn' })} className={`${button} text-red-700`}>Xác nhận hủy đơn</button>
                <button type="button" disabled={busy} onClick={() => setConfirmation({ id: order.id, reject: true, label: 'Từ chối yêu cầu hủy' })} className={button}>Từ chối yêu cầu</button>
              </>}
            </div>
            {confirmation?.id === order.id && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-gray-50 p-3 text-sm">
              <span>{confirmation.status === 'Đã hủy' ? 'Hủy đơn và hoàn lại tồn kho?' : `${confirmation.label}?`}</span>
              <button type="button" disabled={busy} onClick={() => updateOrder(order)} className="rounded-lg bg-red-600 px-3 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Đang xử lý…' : 'Đồng ý'}</button>
              <button type="button" disabled={busy} onClick={() => setConfirmation(null)} className={button}>Quay lại</button>
            </div>}
            {expanded === order.id && <CustomerOrderDetails orderId={order.id} token={token} readOnly />}
          </li>;
        })}
      </ul>
      <nav aria-label="Phân trang đơn hàng" className="mt-4 flex flex-wrap items-center justify-end gap-3 text-sm">
        <button type="button" disabled={busy || filters.page <= 1} onClick={() => changeFilters({ page: filters.page - 1 })} className={button}>Trang trước</button>
        <span>Trang {filters.page}/{pageCount}</span>
        <button type="button" disabled={busy || filters.page >= pageCount} onClick={() => changeFilters({ page: filters.page + 1 })} className={button}>Trang sau</button>
      </nav>
    </>}
  </section>;
}
