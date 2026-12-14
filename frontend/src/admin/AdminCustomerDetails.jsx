import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../data.js';
import CustomerOrderDetails from '../pages/CustomerOrderDetails.jsx';
import { apiRequest } from './api.js';

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const buttonClass = 'rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold hover:bg-gray-50';

function isBackdrop(event) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right
    || event.clientY < top || event.clientY > bottom;
}

export default function AdminCustomerDetails({ customerId, token, onClose }) {
  const dialogRef = useRef(null);
  const startedOnBackdrop = useRef(false);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/admin/customers/${encodeURIComponent(customerId)}`, { signal: controller.signal }, token)
      .then(result => {
        if (!result?.customer || !Array.isArray(result.orders)) throw new Error('Dữ liệu khách hàng không hợp lệ.');
        if (!controller.signal.aborted) setDetails(result);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [customerId, token, attempt]);

  const customer = details?.customer;

  return <dialog ref={dialogRef} aria-labelledby="admin-customer-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onPointerDown={event => { startedOnBackdrop.current = isBackdrop(event); }}
    onClick={event => {
      const shouldClose = startedOnBackdrop.current && isBackdrop(event);
      startedOnBackdrop.current = false;
      if (shouldClose) onClose();
    }}
    className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl backdrop:bg-gray-950/50 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="admin-customer-title" className="min-w-0 break-words text-xl font-bold">{customer?.fullName || 'Chi tiết khách hàng'}</h2>
      <button type="button" onClick={onClose} className={buttonClass}>Đóng</button>
    </header>

    {error && <div className="mt-4 space-y-2">
      <p role="alert" className="text-sm text-red-700">{error}</p>
      <button type="button" className={buttonClass} onClick={() => { setError(''); setAttempt(value => value + 1); }}>Thử lại</button>
    </div>}
    {!details && !error && <p role="status" className="mt-4 text-sm text-gray-600">Đang tải thông tin khách hàng…</p>}
    {customer && <>
      <dl className="mt-5 grid gap-4 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
        {[
          ['Email', customer.email],
          ['Số điện thoại', customer.phone],
          ['Địa chỉ', customer.address],
          ['Ngày đăng ký', dateFormat.format(new Date(customer.createdAt))],
          ['Tài khoản', customer.isActive ? 'Đang hoạt động' : 'Không hoạt động'],
        ].map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-gray-500">{label}</dt>
          <dd className="mt-1 break-words font-semibold">{value || 'Chưa cập nhật'}</dd>
        </div>)}
      </dl>
      <h3 className="mt-6 font-bold">Đơn đã đặt ({details.orders.length})</h3>
      {details.orders.length === 0 && <p className="mt-3 text-sm text-gray-600">Khách hàng chưa đặt đơn nào.</p>}
      <ul className="mt-3 space-y-3">
        {details.orders.map(order => <li key={order.id} className="rounded-xl border border-gray-200 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{order.orderCode} · {formatPrice(Number(order.totalAmount))}</p>
              <p className="mt-1 text-gray-600">{dateFormat.format(new Date(order.orderDate))} · {order.status}</p>
              {order.cancellationRequested && order.status !== 'Đã hủy' && <p className="mt-1 text-amber-800">Chờ xác nhận hủy</p>}
            </div>
            <button type="button" className={buttonClass} aria-expanded={expandedOrder === order.id}
              onClick={() => setExpandedOrder(current => current === order.id ? null : order.id)}>
              {expandedOrder === order.id ? 'Ẩn chi tiết' : 'Xem đơn hàng'}
            </button>
          </div>
          {expandedOrder === order.id && <CustomerOrderDetails key={order.id} orderId={order.id} token={token} readOnly />}
        </li>)}
      </ul>
    </>}
  </dialog>;
}
