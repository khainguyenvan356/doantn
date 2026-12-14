import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatPrice } from '../data.js';
import { apiRequest } from './api.js';
import AdminCustomerDetails from './AdminCustomerDetails.jsx';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const button = 'rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50';

export default function AdminCustomersPage({ token }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteFeedback, setDeleteFeedback] = useState(null);
  const current = result?.query === query && result?.revision === revision && result?.token === token ? result : null;

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query });
    apiRequest(`/admin/customers?${params}`, { signal: controller.signal }, token)
      .then(customers => {
        if (!Array.isArray(customers)) throw new Error('Dữ liệu khách hàng không hợp lệ.');
        if (!controller.signal.aborted) setResult({ token, query, revision, customers });
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ token, query, revision, error: error.message });
      });
    return () => controller.abort();
  }, [token, query, revision]);

  function submit(event) {
    event.preventDefault();
    setQuery(search.trim());
    setRevision(value => value + 1);
  }

  async function removeCustomer(event, customer) {
    event.stopPropagation();
    if (deletingId !== null) return;
    if (!window.confirm(`Xóa khách hàng “${customer.fullName}”? Tài khoản sẽ không đăng nhập được. Các đơn hàng đã đặt vẫn được giữ.`)) return;
    setDeletingId(customer.id);
    setDeleteFeedback(null);
    try {
      const result = await apiRequest(`/admin/customers/${encodeURIComponent(customer.id)}`, { method: 'DELETE' }, token);
      if (!result?.success) throw new Error('Không nhận được xác nhận xóa khách hàng.');
      setSelectedId(currentId => currentId === customer.id ? null : currentId);
      setDeleteFeedback({ message: `Đã xóa khách hàng “${customer.fullName}” khỏi danh sách.` });
      setRevision(value => value + 1);
    } catch (error) {
      setDeleteFeedback({ message: error.message || 'Không thể xóa khách hàng.', error: true });
    } finally {
      setDeletingId(null);
    }
  }

  return <section className="space-y-5">
    <h1 className="text-2xl font-black text-gray-900">Khách hàng</h1>
    {deleteFeedback && <p role={deleteFeedback.error ? 'alert' : 'status'}
      className={`rounded-lg px-4 py-3 text-sm ${deleteFeedback.error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
      {deleteFeedback.message}
    </p>}
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <form onSubmit={submit} className="flex flex-wrap gap-2 border-b border-gray-100 p-4">
        <input aria-label="Tìm khách hàng" placeholder="Tên, email hoặc số điện thoại" value={search}
          onChange={event => setSearch(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm sm:max-w-sm" />
        <button className={button} type="submit">Tìm kiếm</button>
        {query && <button className={button} type="button" onClick={() => { setSearch(''); setQuery(''); }}>Xóa bộ lọc</button>}
      </form>
      {!current && <p role="status" className="p-4 text-sm text-gray-600">Đang tải khách hàng…</p>}
      {current?.error && <div className="p-4">
        <p role="alert" className="mb-2 text-sm text-red-700">{current.error}</p>
        <button type="button" className={button} onClick={() => setRevision(value => value + 1)}>Thử lại</button>
      </div>}
      {current?.customers?.length === 0 && <p className="p-4 text-sm text-gray-600">{query ? 'Không tìm thấy khách hàng phù hợp.' : 'Chưa có khách hàng.'}</p>}
      {current?.customers?.length > 0 && <>
        <p className="px-4 py-3 text-xs text-gray-600">Hiển thị {current.customers.length} khách hàng{current.customers.length === 200 ? ' (tối đa 200 kết quả; dùng tìm kiếm để thu hẹp danh sách)' : ''}. Chi tiêu chỉ tính đơn hoàn thành.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr>
              {['Khách hàng', 'Số điện thoại', 'Địa chỉ', 'Ngày đăng ký', 'Số đơn', 'Đã chi tiêu', 'Thao tác'].map(label =>
                <th scope="col" key={label} className="px-4 py-3">{label}</th>)}
            </tr></thead>
            <tbody>{current.customers.map(customer => <tr key={customer.id}
              onClick={() => setSelectedId(customer.id)}
              className="cursor-pointer border-t border-gray-100 hover:bg-gray-50 focus-within:bg-gray-50">
              <th scope="row" className="px-4 py-3 text-left">
                <button type="button" aria-haspopup="dialog" className="rounded text-left font-semibold text-red-700 hover:underline"
                  onClick={event => { event.stopPropagation(); setSelectedId(customer.id); }}>{customer.fullName}</button>
                <span className="block break-all text-xs font-normal text-gray-600">{customer.email}</span>
              </th>
              <td className="px-4 py-3">{customer.phone || '—'}</td>
              <td className="max-w-56 break-words px-4 py-3">{customer.address || '—'}</td>
              <td className="whitespace-nowrap px-4 py-3">{customer.createdAt ? dateFormat.format(new Date(customer.createdAt)) : '—'}</td>
              <td className="px-4 py-3">{customer.orderCount}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatPrice(Number(customer.totalSpent))}</td>
              <td className="px-4 py-3">
                <button type="button" disabled={deletingId !== null} aria-label={`Xóa khách hàng ${customer.fullName}`}
                  onClick={event => removeCustomer(event, customer)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 size={15} aria-hidden="true" />{deletingId === customer.id ? 'Đang xóa…' : 'Xóa'}
                </button>
              </td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </div>
    {selectedId !== null && <AdminCustomerDetails key={selectedId} customerId={selectedId} token={token} onClose={() => setSelectedId(null)} />}
  </section>;
}
