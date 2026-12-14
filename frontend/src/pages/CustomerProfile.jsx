import { useState } from 'react';

const inputClass = 'mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-100 read-only:bg-gray-50';
const secondaryButton = 'rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold hover:border-red-200 hover:text-red-600 disabled:opacity-50';

export default function CustomerProfile({ customer, onSave }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const fullName = fields.get('fullName').trim();
    const phone = fields.get('phone').trim();
    const address = fields.get('address').trim();
    setError('');

    if (fullName.length < 2) {
      setError('Họ và tên cần ít nhất 2 ký tự.');
      return;
    }
    if (!/^[0-9+() -]{9,20}$/.test(phone) || phone.replace(/\D/g, '').length < 9) {
      setError('Vui lòng nhập số điện thoại hợp lệ, có ít nhất 9 chữ số.');
      return;
    }

    setSaving(true);
    try {
      await onSave({ fullName, phone, address });
      setEditing(false);
      setSaved(true);
    } catch (err) {
      setError(err instanceof TypeError ? 'Không thể kết nối. Vui lòng thử lại.' : err.message);
    } finally {
      setSaving(false);
    }
  }

  return <>
    <h2 className="text-lg font-bold">Thông tin cá nhân</h2>
    {saved && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Đã lưu thông tin cá nhân.</p>}
    {editing ? (
      <form onSubmit={submit} aria-busy={saving} className="mt-5 space-y-5">
        <fieldset disabled={saving} className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Họ và tên
            <input name="fullName" autoComplete="name" defaultValue={customer.full_name} required minLength={2} maxLength={160} className={inputClass} />
          </label>
          <label className="block text-sm font-semibold">Số điện thoại
            <input name="phone" type="tel" autoComplete="tel" defaultValue={customer.phone} required maxLength={20} className={inputClass} />
          </label>
          <label className="block text-sm font-semibold sm:col-span-2">Email đăng nhập (không chỉnh sửa)
            <input type="email" value={customer.email ?? ''} readOnly className={inputClass} />
          </label>
          <label className="block text-sm font-semibold sm:col-span-2">Địa chỉ mặc định
            <textarea name="address" autoComplete="street-address" defaultValue={customer.address ?? ''} rows={3} className={inputClass} />
          </label>
        </fieldset>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={saving} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
          <button type="button" disabled={saving} onClick={() => { setError(''); setEditing(false); }} className={secondaryButton}>Hủy</button>
        </div>
      </form>
    ) : (
      <>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ['Họ và tên', customer.full_name],
            ['Số điện thoại', customer.phone],
            ['Email', customer.email],
            ['Địa chỉ mặc định', customer.address || 'Chưa cập nhật'],
          ].map(([label, value]) => <div key={label} className="min-w-0 rounded-xl bg-gray-50 p-4">
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-bold">{value}</dd>
          </div>)}
        </dl>
        <button type="button" onClick={() => { setSaved(false); setEditing(true); }} className={`mt-5 ${secondaryButton}`}>Chỉnh sửa thông tin</button>
      </>
    )}
  </>;
}
