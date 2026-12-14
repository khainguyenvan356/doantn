import { useEffect, useState } from 'react';
import { formatPrice } from '../data.js';
import { apiRequest } from '../services/api.js';

export default function CustomerOrderDetails({ orderId, token, onOrderUpdate, readOnly = false }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiRequest(`/orders/${encodeURIComponent(orderId)}`, { signal: controller.signal }, token)
      .then(result => {
        if (!result || !Array.isArray(result.items)) throw new Error('Dữ liệu chi tiết đơn hàng không hợp lệ.');
        if (!controller.signal.aborted) {
          setOrder(result);
          onOrderUpdate?.(result);
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [orderId, token, attempt, onOrderUpdate]);

  async function requestCancellation(event) {
    event.preventDefault();
    if (cancelBusy) return;
    if (reason.trim().length < 3) {
      setCancelError('Vui lòng nhập lý do hủy ít nhất 3 ký tự.');
      return;
    }
    setCancelBusy(true);
    setCancelError('');
    try {
      const updated = await apiRequest(`/orders/${encodeURIComponent(orderId)}/cancel-request`, {
        method: 'POST',
        body: { reason: reason.trim() },
      }, token);
      setOrder(current => ({ ...current, ...updated }));
      onOrderUpdate(updated);
      setCancelOpen(false);
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelBusy(false);
    }
  }

  if (!token) return <p role="alert" className="mt-4 text-sm text-red-600">Vui lòng đăng nhập lại để xem chi tiết đơn hàng.</p>;
  if (error) return <div className="mt-4 space-y-2 text-sm">
    <p role="alert" className="text-red-600">{error}</p>
    <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1); }} className="font-semibold text-red-700 hover:underline">Thử lại</button>
  </div>;
  if (!order) return <p role="status" className="mt-4 text-sm text-gray-500">Đang tải chi tiết đơn hàng…</p>;

  const delivery = [
    ['Người nhận', order.receiverName],
    ['Số điện thoại', order.receiverPhone],
    ['Địa chỉ giao hàng', order.shippingAddress],
    ['Thanh toán', { COD: 'Thanh toán khi nhận hàng', BANK_TRANSFER: 'Chuyển khoản' }[order.paymentMethod] || order.paymentMethod],
  ];

  return <div className="mt-4 space-y-4 rounded-xl bg-gray-50 p-4 text-sm">
    <h3 className="font-bold text-gray-900">Chi tiết đơn {order.orderCode}</h3>
    <dl className="grid gap-3 sm:grid-cols-2">
      {delivery.map(([label, value]) => <div key={label}>
        <dt className="text-xs text-gray-500">{label}</dt>
        <dd className="mt-1 break-words font-medium text-gray-800">{value || '—'}</dd>
      </div>)}
    </dl>
    <div>
      <h4 className="font-bold text-gray-900">Sản phẩm</h4>
      {order.items.length === 0 && <p className="mt-2 text-gray-500">Không có thông tin sản phẩm cho đơn này.</p>}
      <ul className="mt-2 divide-y divide-gray-200">
        {order.items.map((item, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div>
            <p className="font-medium text-gray-800">{item.name || 'Sản phẩm không còn trong danh mục'}</p>
            <p className="text-xs text-gray-500">{item.quantity} × {formatPrice(Number(item.unitPrice))}</p>
          </div>
          <span className="font-semibold">{formatPrice(Number(item.totalPrice))}</span>
        </li>)}
      </ul>
    </div>
    <p className="flex justify-between gap-2 border-t border-gray-200 pt-3 font-bold">
      <span>Tổng tiền</span><span className="text-red-600">{formatPrice(Number(order.totalAmount))}</span>
    </p>
    {!readOnly && order.status !== 'Đã hủy' && order.cancellationRequested && (
      <p role="status" className="rounded-lg bg-amber-50 p-3 text-amber-800">Đã gửi yêu cầu. Đơn chưa bị hủy và đang chờ quản trị viên xác nhận.</p>
    )}
    {!readOnly && ['Chờ xác nhận', 'Đang đóng gói'].includes(order.status) && !order.cancellationRequested && (
      cancelOpen ? <form onSubmit={requestCancellation} className="space-y-3 border-t border-gray-200 pt-4">
        <label className="block font-medium">
          Lý do hủy
          <textarea required minLength={3} maxLength={500} rows={3} value={reason} onChange={event => setReason(event.target.value)} disabled={cancelBusy} className="mt-2 block w-full rounded-lg border border-gray-200 bg-white p-3" />
        </label>
        {cancelError && <p role="alert" className="text-red-600">{cancelError}</p>}
        <div className="flex flex-wrap gap-3">
          <button disabled={cancelBusy} className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50">{cancelBusy ? 'Đang gửi…' : 'Gửi yêu cầu hủy'}</button>
          <button type="button" disabled={cancelBusy} onClick={() => setCancelOpen(false)} className="px-2 py-2 text-gray-600">Quay lại</button>
        </div>
      </form> : <button type="button" onClick={() => setCancelOpen(true)} className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50">Yêu cầu hủy đơn</button>
    )}
  </div>;
}
