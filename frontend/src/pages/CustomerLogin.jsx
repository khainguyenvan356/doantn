import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react';
import { apiRequest } from '../services/api.js';

export default function CustomerLogin({ onLogin, onBack, register, onToggleMode, backLabel = 'Quay lại cửa hàng' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const body = { email: fields.get('email').trim(), password: fields.get('password') };
    setError('');
    if (register) {
      body.fullName = fields.get('fullName').trim();
      body.phone = fields.get('phone').trim();
      if (body.fullName.length < 2) {
        setError('Họ và tên cần ít nhất 2 ký tự.');
        return;
      }
      if (!/^[0-9+()\s-]{9,20}$/.test(body.phone)) {
        setError('Vui lòng nhập số điện thoại hợp lệ (9–20 ký tự).');
        return;
      }
      if (body.password !== fields.get('confirmPassword')) {
        setError('Mật khẩu nhập lại chưa khớp.');
        return;
      }
    }
    setBusy(true);
    setError('');
    try {
      const session = await apiRequest(register ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body,
      });
      if (!session?.accessToken || session.user?.role !== 'CUSTOMER') {
        throw new Error('Vui lòng sử dụng tài khoản khách hàng.');
      }
      localStorage.setItem('lubeCenterCustomerToken', session.accessToken);
      onLogin(session.user);
    } catch (err) {
      setError(err instanceof TypeError ? 'Không thể kết nối. Vui lòng thử lại sau.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  const inputClass = 'w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-50 disabled:opacity-60';

  return (
    <main className="bg-gray-50 px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-md">
        <button onClick={onBack} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-red-600 focus-visible:outline-red-600">
          <ArrowLeft size={16} /> {backLabel}
        </button>
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <section className="p-6 sm:p-8" aria-labelledby="login-heading">
            <h1 id="login-heading" className="text-2xl font-bold tracking-tight text-gray-900">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
            <form key={register ? 'register' : 'login'} onSubmit={submit} aria-busy={busy} className="mt-6 space-y-5">
              {register && <>
                <div>
                  <label htmlFor="customer-name" className="mb-2 block text-sm font-semibold text-gray-700">Họ và tên</label>
                  <input id="customer-name" name="fullName" autoComplete="name" minLength={2} required disabled={busy} className={`${inputClass} pl-4`} placeholder="Nhập họ và tên" />
                </div>
                <div>
                  <label htmlFor="customer-phone" className="mb-2 block text-sm font-semibold text-gray-700">Số điện thoại</label>
                  <input id="customer-phone" name="phone" type="tel" autoComplete="tel" required disabled={busy} className={`${inputClass} pl-4`} placeholder="Nhập số điện thoại" />
                </div>
              </>}
              <div>
                <label htmlFor="customer-email" className="mb-2 block text-sm font-semibold text-gray-700">Email</label>
                <div className="relative">
                  <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input id="customer-email" name="email" type="email" autoComplete="username" placeholder="ban@example.com" required disabled={busy} className={inputClass} />
                </div>
              </div>
              <div>
                <label htmlFor="customer-password" className="mb-2 block text-sm font-semibold text-gray-700">Mật khẩu</label>
                <div className="relative">
                  <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input id="customer-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : 1} placeholder={register ? 'Ít nhất 8 ký tự' : 'Nhập mật khẩu'} required disabled={busy} className={`${inputClass} pr-12`} />
                  <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-3 text-gray-400 hover:text-gray-700 focus-visible:outline-red-600">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {register && <div>
                <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-gray-700">Nhập lại mật khẩu</label>
                <input id="confirm-password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required disabled={busy} className={`${inputClass} pl-4`} placeholder="Nhập lại mật khẩu" />
              </div>}
              {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">{error}</p>}
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-100 transition hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-wait disabled:opacity-60">
                {busy ? <><LoaderCircle size={18} className="animate-spin" /> Đang xử lý…</> : <>{register ? 'Đăng ký' : 'Đăng nhập'} <ArrowRight size={18} /></>}
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-gray-500">
              {register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
              <button type="button" disabled={busy} onClick={onToggleMode} className="rounded font-semibold text-red-600 hover:underline focus-visible:outline-red-600 disabled:opacity-50">
                {register ? 'Đăng nhập' : 'Đăng ký ngay'}
              </button>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
