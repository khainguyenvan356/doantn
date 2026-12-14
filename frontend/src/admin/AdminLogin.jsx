import { useState } from 'react';
import { Droplets, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { ADMIN_TOKEN_KEY, apiRequest } from './api.js';


export default function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const session = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      }, null);
      if (!session?.accessToken || session.user?.role !== 'ADMIN') {
        setError('Tài khoản này không có quyền quản trị.');
        return;
      }
      sessionStorage.setItem(ADMIN_TOKEN_KEY, session.accessToken);
      onLogin(session.accessToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-8">
    <section className="w-full max-w-[440px] rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-10">
      <a href="/" className="mx-auto flex w-fit items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-600 text-white"><Droplets size={24} fill="currentColor" /></span><span><b className="block text-lg text-slate-900">LUBE<span className="text-red-600">CENTER</span></b><small className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Admin workspace</small></span></a>
      <div className="mt-8 text-center"><p className="text-xs font-bold uppercase tracking-[.18em] text-red-600">Quản trị cửa hàng</p><h1 className="mt-2 text-2xl font-black text-slate-900">Đăng nhập Admin</h1><p className="mt-2 text-sm text-slate-500">Đăng nhập để quản lý đơn hàng của cửa hàng.</p></div>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <label className="block text-sm font-semibold text-slate-700">Email<div className="relative mt-2"><Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} placeholder="admin@example.com" className="w-full rounded-xl border border-slate-200 py-3.5 pl-11 pr-3 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" /></div></label>
        <label className="block text-sm font-semibold text-slate-700">Mật khẩu<div className="relative mt-2"><LockKeyhole size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input required type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Nhập mật khẩu" className="w-full rounded-xl border border-slate-200 py-3.5 pl-11 pr-12 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-red-600 py-3.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50">{busy ? 'Đang đăng nhập…' : 'Đăng nhập quản trị'}</button>
      </form>
      <a href="/" className="mt-5 block text-center text-sm font-semibold text-slate-500 hover:text-red-600">← Quay về cửa hàng</a>
    </section>
  </main>;
}
