import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Box, CalendarDays,
  Check, ChevronDown, CircleDollarSign, Download, Ellipsis, Eye, LayoutDashboard,
  FolderTree, LogOut, Menu, Package, Search, Settings, ShoppingCart, Truck, Users, X,
} from 'lucide-react';
import CategoriesPage from './CategoriesPage.jsx';
import AdminLogin from './AdminLogin.jsx';
import { ADMIN_TOKEN_KEY, apiRequest } from './api.js';

const orders = [
  { id: '#LC-261207-0182', customer: 'Nguyễn Minh Anh', item: 'Motul 3100 Gold 4T', date: '07/12/2026', total: 390000, status: 'Chờ xác nhận' },
  { id: '#LC-261207-0181', customer: 'Trần Quốc Bảo', item: 'Shell Helix Ultra 5W30', date: '07/12/2026', total: 890000, status: 'Đang giao' },
  { id: '#LC-261206-0179', customer: 'Lê Hoàng Nam', item: 'Castrol Power1 Ultimate', date: '06/12/2026', total: 490000, status: 'Đã hoàn thành' },
  { id: '#LC-261206-0178', customer: 'Phạm Thu Hà', item: 'Nước làm mát Motul', date: '06/12/2026', total: 225000, status: 'Đã hoàn thành' },
  { id: '#LC-261205-0175', customer: 'Đỗ Thành Đạt', item: 'Lọc dầu Bosch Premium', date: '05/12/2026', total: 330000, status: 'Đang giao' },
];

const products = [
  { name: 'Motul 3100 Gold 4T', category: 'Dầu nhớt xe máy', sku: 'MOT-3100-1L', price: 195000, stock: 38, color: 'bg-rose-50 text-rose-600', icon: 'M' },
  { name: 'Shell Helix Ultra 5W30', category: 'Dầu nhớt ô tô', sku: 'SH-HXU-4L', price: 890000, stock: 7, color: 'bg-amber-50 text-amber-700', icon: 'S' },
  { name: 'Nước làm mát Motul', category: 'Dung dịch', sku: 'MOT-COOL-1L', price: 225000, stock: 24, color: 'bg-sky-50 text-sky-700', icon: 'M' },
  { name: 'Lọc dầu Bosch Premium', category: 'Phụ kiện', sku: 'BOS-FILTER', price: 165000, stock: 4, color: 'bg-slate-100 text-slate-700', icon: 'B' },
];

const navItems = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'orders', label: 'Đơn hàng', icon: ShoppingCart, badge: '8' },
  { id: 'products', label: 'Sản phẩm', icon: Package },
  { id: 'categories', label: 'Danh mục', icon: FolderTree },
  { id: 'customers', label: 'Khách hàng', icon: Users },
  { id: 'reports', label: 'Báo cáo', icon: Activity },
];

const formatPrice = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

function Status({ status }) {
  const styles = status === 'Đã hoàn thành' ? 'bg-emerald-50 text-emerald-700' : status === 'Đang giao' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700';
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold ${styles}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

function Sidebar({ active, setActive, open, setOpen }) {
  return <>
    {open && <button className="fixed inset-0 z-40 bg-gray-950/35 lg:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col border-r border-gray-100 bg-white transition-transform lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-gray-100 px-6">
        <a href="/" className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-red-600 text-sm font-black text-white shadow-md shadow-red-200">LC</span><span><b className="block text-sm tracking-tight text-gray-900">LUBE<span className="text-red-600">CENTER</span></b><small className="text-[10px] font-semibold uppercase tracking-[.17em] text-gray-400">Quản trị hệ thống</small></span></a>
        <button className="grid h-9 w-9 place-items-center rounded-lg text-gray-400 hover:bg-gray-50 lg:hidden" onClick={() => setOpen(false)} aria-label="Đóng menu"><X size={18} /></button>
      </div>
      <div className="px-4 pt-7"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-gray-400">Quản lý cửa hàng</p><nav className="space-y-1">{navItems.map(({ id, label, icon: Icon, badge }) => <button key={id} onClick={() => { setActive(id); setOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${active === id ? 'bg-red-50 text-red-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}><Icon size={17} strokeWidth={active === id ? 2.2 : 1.8} /><span className="flex-1">{label}</span>{badge && <span className={`rounded-md px-2 py-0.5 text-[10px] ${active === id ? 'bg-white text-red-600' : 'bg-gray-100 text-gray-500'}`}>{badge}</span>}</button>)}</nav></div>
      <div className="mt-8 px-4"><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-gray-400">Hệ thống</p><button onClick={() => { setActive('settings'); setOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold ${active === 'settings' ? 'bg-red-50 text-red-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}><Settings size={17} /><span>Cài đặt</span></button></div>
      <div className="mt-auto p-4"><div className="rounded-2xl bg-gray-50 p-4"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-red-600"><CircleDollarSign size={17} /></span><b className="text-xs text-gray-800">Trung tâm hỗ trợ</b></div><p className="mt-2 text-[11px] leading-5 text-gray-500">Cần trợ giúp với hệ thống quản lý?</p><button className="mt-2 text-[11px] font-bold text-red-600">Liên hệ hỗ trợ <ArrowRight className="ml-1 inline" size={12} /></button></div><p className="mt-4 px-1 text-[10px] text-gray-400">Lube Center Admin · v1.0</p></div>
    </aside>
  </>;
}

function Topbar({ setMobileOpen }) {
  return <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-gray-100 bg-white/90 px-4 backdrop-blur sm:px-7 xl:px-9">
    <div className="flex items-center gap-3"><button onClick={() => setMobileOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 text-gray-600 lg:hidden" aria-label="Mở menu"><Menu size={18} /></button><div><p className="text-[11px] font-medium text-gray-400">Thứ Hai, 07 tháng 12, 2026</p><p className="text-sm font-bold text-gray-800">Chào buổi sáng, Admin <span>👋</span></p></div></div>
    <div className="flex items-center gap-2 sm:gap-3"><button className="hidden h-10 items-center gap-2 rounded-xl border border-gray-200 px-3 text-xs font-semibold text-gray-600 sm:flex"><CalendarDays size={15} className="text-gray-400" /> 30 ngày qua <ChevronDown size={14} /></button><button className="relative grid h-10 w-10 place-items-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50" aria-label="Thông báo"><Bell size={17} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" /></button><div className="mx-1 h-8 w-px bg-gray-100" /><button className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-full bg-gray-900 text-xs font-bold text-white">AD</span><span className="hidden text-left sm:block"><b className="block text-xs text-gray-800">Admin</b><small className="text-[10px] text-gray-400">Quản trị viên</small></span><ChevronDown className="hidden text-gray-400 sm:block" size={14} /></button></div>
  </header>;
}

function StatCard({ title, value, change, positive = true, icon: Icon, tone }) {
  return <article className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm shadow-gray-100/50 sm:p-5"><div className="flex items-start justify-between"><p className="text-xs font-semibold text-gray-500">{title}</p><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><Icon size={17} /></span></div><p className="mt-3 text-2xl font-black tracking-tight text-gray-900 sm:text-[26px]">{value}</p><div className="mt-3 flex items-center gap-1.5"><span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${positive ? 'text-emerald-600' : 'text-red-600'}`}>{positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{change}</span><span className="text-[10px] text-gray-400">so với kỳ trước</span></div></article>;
}

function RevenueChart({ range }) {
  const values = range === '7 ngày' ? [42, 54, 48, 70, 61, 78, 92] : [28, 45, 38, 57, 43, 69, 58, 78, 65, 88, 72, 96];
  const points = values.map((v, i) => `${24 + i * (752 / (values.length - 1))},${202 - v * 1.7}`).join(' ');
  const area = `24,205 ${points} 776,205`;
  const labels = range === '7 ngày' ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] : ['01/12', '03/12', '05/12', '07/12', '09/12', '11/12', '13/12', '15/12', '17/12', '19/12', '21/12', '23/12'];
  return <div className="mt-6"><div className="mb-2 flex justify-between text-[10px] text-gray-400"><span>12 tr</span><span>9 tr</span><span>6 tr</span><span>3 tr</span><span>0</span></div><svg viewBox="0 0 800 225" className="h-[190px] w-full overflow-visible sm:h-[225px]" role="img" aria-label="Biểu đồ doanh thu"><defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ef4444" stopOpacity=".18" /><stop offset="100%" stopColor="#ef4444" stopOpacity="0" /></linearGradient></defs>{[35, 77, 119, 161, 203].map(y => <line key={y} x1="24" x2="776" y1={y} y2={y} stroke="#f1f2f4" strokeDasharray="4 5" />)}<polygon points={area} fill="url(#revenueFill)" /><polyline points={points} fill="none" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{values.map((value, i) => <circle key={i} cx={24 + i * (752 / (values.length - 1))} cy={202 - value * 1.7} r="3.5" fill="white" stroke="#dc2626" strokeWidth="2" />)}</svg><div className="mt-1 flex justify-between text-[9px] text-gray-400 sm:text-[10px]">{labels.map((label, i) => <span key={label} className={range !== '7 ngày' && i % 2 ? 'hidden sm:inline' : ''}>{label}</span>)}</div></div>;
}

function OrdersTable({ compact = false, rows = orders }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[690px] border-collapse text-left"><thead><tr className="border-y border-gray-100 text-[10px] font-bold uppercase tracking-[.08em] text-gray-400"><th className="px-5 py-3.5">Mã đơn hàng</th><th className="px-4 py-3.5">Khách hàng</th><th className="px-4 py-3.5">Sản phẩm</th><th className="px-4 py-3.5">Ngày đặt</th><th className="px-4 py-3.5">Tổng tiền</th><th className="px-4 py-3.5">Trạng thái</th>{!compact && <th className="px-4 py-3.5" />}</tr></thead><tbody>{rows.map(order => <tr key={order.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/70"><td className="whitespace-nowrap px-5 py-4 text-xs font-bold text-gray-800">{order.id}</td><td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-gray-700">{order.customer}</td><td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">{order.item}</td><td className="whitespace-nowrap px-4 py-4 text-xs text-gray-500">{order.date}</td><td className="whitespace-nowrap px-4 py-4 text-xs font-bold text-gray-800">{formatPrice(order.total)}</td><td className="whitespace-nowrap px-4 py-4"><Status status={order.status} /></td>{!compact && <td className="px-4 py-4"><button className="text-gray-400 hover:text-gray-700" aria-label="Thao tác đơn hàng"><Ellipsis size={17} /></button></td>}</tr>)}</tbody></table></div>;
}

function Overview({ setActive }) {
  const [range, setRange] = useState('30 ngày');
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold text-red-600">TỔNG QUAN CỬA HÀNG</p><h1 className="mt-1 text-2xl font-black tracking-tight text-gray-900">Bảng điều khiển</h1><p className="mt-1 text-xs text-gray-500">Theo dõi tình hình kinh doanh của Lube Center.</p></div><button onClick={() => setActive('reports')} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-600 hover:border-gray-300"><Download size={15} /> Xuất báo cáo</button></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4"><StatCard title="Doanh thu" value="42,85 tr" change="12,8%" icon={CircleDollarSign} tone="bg-red-50 text-red-600" /><StatCard title="Đơn hàng" value="286" change="8,2%" icon={ShoppingCart} tone="bg-blue-50 text-blue-600" /><StatCard title="Sản phẩm đã bán" value="419" change="5,4%" icon={Box} tone="bg-violet-50 text-violet-600" /><StatCard title="Khách hàng mới" value="94" change="2,1%" positive={false} icon={Users} tone="bg-amber-50 text-amber-600" /></div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[1.65fr_1fr]"><section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm shadow-gray-100/50 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-gray-900">Doanh thu</h2><p className="mt-1 text-[11px] text-gray-400">Tổng quan doanh số theo thời gian</p><p className="mt-3 text-2xl font-black text-gray-900">42.850.000₫ <span className="ml-1 text-[11px] font-bold text-emerald-600">↑ 12,8%</span></p></div><div className="flex rounded-lg bg-gray-50 p-1">{['7 ngày', '30 ngày'].map(x => <button key={x} onClick={() => setRange(x)} className={`rounded-md px-2.5 py-1.5 text-[10px] font-bold ${range === x ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-400'}`}>{x}</button>)}</div></div><RevenueChart range={range} /></section>
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm shadow-gray-100/50 sm:p-5"><div className="flex items-start justify-between"><div><h2 className="text-sm font-bold text-gray-900">Tình trạng đơn hàng</h2><p className="mt-1 text-[11px] text-gray-400">Phân loại đơn trong tháng</p></div><button className="grid h-8 w-8 place-items-center rounded-lg text-gray-400 hover:bg-gray-50" aria-label="Thêm tùy chọn"><Ellipsis size={18} /></button></div><div className="mt-5 flex items-center justify-center"><div className="relative grid h-40 w-40 place-items-center rounded-full" style={{ background: 'conic-gradient(#dc2626 0 38%, #3b82f6 38% 69%, #10b981 69% 92%, #f59e0b 92% 100%)' }}><div className="grid h-[118px] w-[118px] content-center justify-items-center rounded-full bg-white"><span className="text-2xl font-black text-gray-900">286</span><span className="text-[10px] text-gray-400">Tổng đơn hàng</span></div></div></div><div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3">{[['Chờ xác nhận', '38%', 'bg-red-600'], ['Đang giao', '31%', 'bg-blue-500'], ['Hoàn thành', '23%', 'bg-emerald-500'], ['Đã hủy', '8%', 'bg-amber-500']].map(([label, amount, color]) => <div key={label} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${color}`} /><span className="flex-1 text-[10px] text-gray-500">{label}</span><b className="text-[10px] text-gray-800">{amount}</b></div>)}</div></section></div>
    <section className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm shadow-gray-100/50"><div className="flex items-center justify-between px-4 py-4 sm:px-5"><div><h2 className="text-sm font-bold text-gray-900">Đơn hàng gần đây</h2><p className="mt-1 text-[11px] text-gray-400">Cập nhật hoạt động mua hàng mới nhất</p></div><button onClick={() => setActive('orders')} className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700">Xem tất cả <ArrowRight size={13} /></button></div><OrdersTable compact rows={orders.slice(0, 4)} /></section>
    <div className="mt-5 grid gap-4 xl:grid-cols-2"><section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm shadow-gray-100/50"><div className="flex items-center justify-between px-4 py-4 sm:px-5"><div><h2 className="text-sm font-bold text-gray-900">Sắp hết hàng</h2><p className="mt-1 text-[11px] text-gray-400">Sản phẩm cần nhập thêm</p></div><button onClick={() => setActive('products')} className="text-[11px] font-bold text-red-600">Quản lý kho</button></div>{products.filter(p => p.stock < 10).map(p => <div key={p.sku} className="flex items-center gap-3 border-t border-gray-50 px-4 py-3 sm:px-5"><span className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-black ${p.color}`}>{p.icon}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-gray-800">{p.name}</p><p className="mt-0.5 text-[10px] text-gray-400">{p.sku} · {p.category}</p></div><span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">Còn {p.stock}</span></div>)}</section><section className="rounded-2xl border border-red-100 bg-gradient-to-br from-red-600 to-red-700 p-5 text-white sm:p-6"><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Truck size={19} /></span><span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold">Hôm nay</span></div><p className="mt-6 text-xs font-medium text-red-100">Đơn cần xử lý</p><p className="mt-1 text-3xl font-black">08 <span className="text-base font-semibold text-red-100">đơn hàng</span></p><p className="mt-2 max-w-xs text-[11px] leading-5 text-red-100">Một số đơn đang chờ xác nhận. Cập nhật trạng thái để khách hàng theo dõi kịp thời.</p><button onClick={() => setActive('orders')} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50">Xử lý đơn hàng <ArrowRight size={14} /></button></section></div>
  </>;
}

function ProductsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const visible = useMemo(() => products.filter(p => (category === 'Tất cả' || p.category === category) && `${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase())), [category, search]);
  return <><PageHeading title="Sản phẩm" subtitle="Quản lý danh mục, giá bán và tình trạng tồn kho." action="+ Thêm sản phẩm" /><div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="relative min-w-[220px] flex-1 sm:max-w-sm"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên hoặc mã sản phẩm..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-red-300" /></div><select value={category} onChange={e => setCategory(e.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-600 outline-none"><option>Tất cả</option>{['Dầu nhớt xe máy', 'Dầu nhớt ô tô', 'Dung dịch', 'Phụ kiện'].map(x => <option key={x}>{x}</option>)}</select></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead><tr className="border-y border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400"><th className="px-5 py-3">Sản phẩm</th><th className="px-4 py-3">Mã SKU</th><th className="px-4 py-3">Giá bán</th><th className="px-4 py-3">Tồn kho</th><th className="px-4 py-3">Danh mục</th><th className="px-4 py-3" /></tr></thead><tbody>{visible.map(p => <tr key={p.sku} className="border-b border-gray-50"><td className="px-5 py-3"><div className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-black ${p.color}`}>{p.icon}</span><span className="text-xs font-bold text-gray-800">{p.name}</span></div></td><td className="px-4 py-3 text-xs text-gray-500">{p.sku}</td><td className="px-4 py-3 text-xs font-bold text-gray-800">{formatPrice(p.price)}</td><td className="px-4 py-3"><span className={`text-xs font-bold ${p.stock < 10 ? 'text-amber-600' : 'text-gray-700'}`}>{p.stock} sản phẩm</span></td><td className="px-4 py-3 text-xs text-gray-500">{p.category}</td><td className="px-4 py-3"><button className="text-gray-400"><Ellipsis size={17} /></button></td></tr>)}</tbody></table>{visible.length === 0 && <p className="p-10 text-center text-sm text-gray-400">Không tìm thấy sản phẩm.</p>}</div></div></>;
}

function PageHeading({ title, subtitle, action }) { return <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold text-red-600">QUẢN LÝ CỬA HÀNG</p><h1 className="mt-1 text-2xl font-black tracking-tight text-gray-900">{title}</h1><p className="mt-1 text-xs text-gray-500">{subtitle}</p></div>{action && <button className="rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-red-200 hover:bg-red-700">{action}</button>}</div>; }

function SectionPage({ active }) {
  if (active === 'orders') return <><PageHeading title="Đơn hàng" subtitle="Theo dõi và cập nhật các đơn hàng của cửa hàng." action="Xuất danh sách" /><div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white"><div className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="relative min-w-[220px] flex-1 sm:max-w-sm"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input placeholder="Tìm mã đơn, tên khách hàng..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-red-300" /></div><select className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-600"><option>Tất cả trạng thái</option><option>Chờ xác nhận</option><option>Đang giao</option><option>Đã hoàn thành</option></select></div><OrdersTable /></div></>;
  if (active === 'products') return <ProductsPage />;
  if (active === 'categories') return <CategoriesPage />;
  const title = active === 'customers' ? 'Khách hàng' : active === 'reports' ? 'Báo cáo' : 'Cài đặt';
  const subtitle = active === 'customers' ? 'Quản lý thông tin và lịch sử mua hàng của khách.' : active === 'reports' ? 'Theo dõi hiệu quả kinh doanh theo từng giai đoạn.' : 'Thiết lập thông tin và tùy chọn quản trị cửa hàng.';
  const icon = active === 'customers' ? Users : active === 'reports' ? Activity : Settings;
  const Icon = icon;
  return <><PageHeading title={title} subtitle={subtitle} />{active === 'customers' ? <section className="mt-5 rounded-2xl border border-gray-100 bg-white p-10 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gray-50 text-gray-400"><Icon size={22} /></span><h2 className="mt-4 text-sm font-bold text-gray-800">Danh sách khách hàng</h2><p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-gray-400">Dữ liệu khách hàng sẽ được hiển thị tại đây khi kết nối với backend.</p></section> : <div className="mt-5 grid gap-4 md:grid-cols-2"><section className="rounded-2xl border border-gray-100 bg-white p-5"><h2 className="text-sm font-bold">{active === 'reports' ? 'Doanh thu theo thời gian' : 'Thông tin cửa hàng'}</h2><p className="mt-2 text-xs leading-5 text-gray-500">{active === 'reports' ? 'Doanh thu tháng này đạt 42.850.000₫, tăng 12,8% so với kỳ trước.' : 'Lube Center · Hotline 1900 6868 · hello@lubecenter.vn'}</p></section><section className="rounded-2xl border border-gray-100 bg-white p-5"><h2 className="text-sm font-bold">{active === 'reports' ? 'Sản phẩm bán chạy' : 'Tùy chọn quản trị'}</h2><p className="mt-2 text-xs leading-5 text-gray-500">{active === 'reports' ? 'Motul 3100 Gold 4T · Shell Helix Ultra · Castrol Power1 Ultimate' : 'Cấu hình thông báo, bảo mật và quyền truy cập sẽ được bổ sung.'}</p></section></div>}</>;
}

export default function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(ADMIN_TOKEN_KEY));
  const [authChecked, setAuthChecked] = useState(false);
  const [active, setActive] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (!token) { setAuthChecked(true); return; }
    if (token === 'demo-session') { setAuthChecked(true); return; }
    apiRequest('/auth/me', {}, token).then(user => {
      if (user?.role !== 'ADMIN') throw new Error('Không có quyền Admin');
      setAuthChecked(true);
    }).catch(() => {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      setToken(null);
      setAuthChecked(true);
    });
  }, [token]);
  if (!authChecked) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm font-medium text-slate-500">Đang kiểm tra quyền quản trị…</main>;
  if (!token) return <AdminLogin onLogin={setToken} />;
  const title = navItems.find(item => item.id === active)?.label || (active === 'settings' ? 'Cài đặt' : 'Tổng quan');
  return <div className="min-h-screen bg-[#f7f8fa] text-gray-800"><div className="mx-auto flex min-h-screen max-w-[1800px]"><Sidebar active={active} setActive={setActive} open={mobileOpen} setOpen={setMobileOpen} /><div className="min-w-0 flex-1"><Topbar setMobileOpen={setMobileOpen} /><main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 xl:px-10">{active === 'overview' ? <Overview setActive={setActive} /> : <SectionPage active={active} />}</main><footer className="px-4 pb-6 text-center text-[10px] text-gray-400">© 2026 Lube Center · Trang quản trị</footer></div></div></div>;
}
