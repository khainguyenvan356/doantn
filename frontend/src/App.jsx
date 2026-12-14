import CartQuantity from './components/CartQuantity.jsx';
import { useShoppingCart } from './services/useShoppingCart.js';
import CustomerProfile from './pages/CustomerProfile.jsx';
import CustomerLogin from './pages/CustomerLogin.jsx';
import CustomerOrderDetails from './pages/CustomerOrderDetails.jsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, Check, LogOut, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Droplets, Flame, Heart, Home, Menu, Minus, PackageCheck, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, Trash2, Truck, UserRound, X } from 'lucide-react';
import { products, formatPrice } from './data.js';
import ChatAssistant from './ChatAssistant.jsx';
import ProductImage from './ProductImage.jsx';
import ProductSearch, { matchesProduct } from './components/ProductSearch.jsx';
import { apiRequest } from './services/api.js';
import { navigate, shopPaths } from './routing.js';

const filterKeys = ['brand', 'type', 'grade', 'kind', 'category'];

function getCustomerToken() {
  return ['lubeCenterCustomerToken', 'customerToken', 'accessToken']
    .map(key => localStorage.getItem(key) || sessionStorage.getItem(key))
    .find(Boolean);
}
function Header({ page, isHome, setPage, setFilters, count, query, setQuery, onCart, customer, onLogout, catalogProducts, catalogStatus, brandOptions, shopCategories, onSearchSelect, searchKey }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const searchBox = <ProductSearch key={searchKey} query={query} products={catalogProducts} status={catalogStatus} onSearch={setQuery} onSelect={product => { setMobileOpen(false); setProductsOpen(false); onSearchSelect(product); }} />;
  const selectCategory = (type, section) => {
    // A vehicle category should include its oils, fluids, and maintenance accessories.
    if (section === 'home') setPage('home');
    else setFilters({ brand: [], type, grade: [], kind: [] });
    setProductsOpen(false);
    setMobileOpen(false);
  };
  const selectBrand = brand => {
    setFilters({ brand: [brand], type: [], grade: [], kind: [] });
    setProductsOpen(false);
    setMobileOpen(false);
  };
  return <>
    <div className="bg-gray-950 text-gray-200"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 text-[11px] sm:px-6 sm:text-xs"><p className="flex items-center gap-2"><ShieldCheck size={14} className="text-red-400" /> Cam kết 100% chính hãng · Giao nhanh toàn quốc</p><p className="hidden sm:block">Hotline hỗ trợ: <b className="text-white">1900 6868</b></p></div></div>
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-x-4 sm:px-6 md:flex-nowrap">
      <button onClick={() => selectCategory([], 'home')} className="flex shrink-0 items-center gap-2 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-red-600 text-white shadow-sm shadow-red-200"><Droplets size={22} fill="currentColor" /></span><span><b className="block text-lg leading-5 tracking-tight text-gray-900">LUBE<span className="text-red-600">CENTER</span></b><small className="text-[10px] font-medium uppercase tracking-[.18em] text-gray-400">Chính hãng · An tâm</small></span></button>
      <div className="hidden min-w-0 flex-1 md:block">{searchBox}</div>
      {customer ? (
        <div className="order-last flex w-full min-w-0 items-center justify-between gap-2 rounded-xl bg-gray-50 px-2 md:order-none md:w-auto md:max-w-xs md:bg-transparent md:px-0">
          <button type="button" onClick={() => setPage('dashboard')} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-2 text-left text-gray-600 hover:bg-gray-100 md:hover:bg-gray-50">
            <UserRound size={19} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[11px] leading-4 text-gray-500">Xin chào,</span>
              <b className="block text-sm leading-5 text-gray-800 [overflow-wrap:anywhere]">{customer.full_name || customer.fullName || 'bạn'}</b>
            </span>
          </button>
          <button type="button" onClick={onLogout} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 px-2.5 py-2 text-xs font-semibold text-gray-600 hover:border-red-200 hover:text-red-600"><LogOut size={15} aria-hidden="true" /> Đăng xuất</button>
        </div>
      ) : <button onClick={() => setPage('login')} className="ml-auto shrink-0 rounded-lg bg-red-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-red-700 sm:px-3 sm:text-sm">Đăng nhập</button>}
      <button onClick={onCart} className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 text-gray-700 hover:border-red-200 hover:text-red-600 ${customer ? 'ml-auto md:ml-0' : ''}`} aria-label="Mở giỏ hàng" title="Giỏ hàng"><ShoppingCart size={19} />{count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{count}</span>}</button>
      <button onClick={() => setMobileOpen(!mobileOpen)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 md:hidden" aria-label="Mở menu">{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button>
    </div><div className="border-t border-gray-100 md:hidden"><div className="mx-auto max-w-7xl px-4 py-2">{searchBox}</div></div>
    <nav className={`${mobileOpen ? 'block' : 'hidden'} border-t border-gray-100 bg-white md:block`}><div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-2 md:flex-row md:items-center md:gap-2 md:px-6">
      <button onClick={() => selectCategory([], 'home')} className={`rounded-lg px-3 py-2 text-left text-sm font-semibold transition md:py-3 ${isHome ? 'bg-red-50 text-red-600 md:bg-red-50' : 'text-gray-600 hover:bg-gray-50 hover:text-red-600'}`}>Trang chủ</button>
      <div className="relative" onMouseEnter={() => setProductsOpen(true)} onMouseLeave={() => setProductsOpen(false)}>
        <button onClick={() => setProductsOpen(true)} className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition md:w-auto md:py-3 ${(page === 'catalog' && !isHome) || page === 'detail' ? 'bg-red-50 text-red-600' : 'text-gray-600 hover:bg-gray-50 hover:text-red-600'}`} aria-expanded={productsOpen} aria-haspopup="true">Sản phẩm <ChevronDown size={15} className={`transition ${productsOpen ? 'rotate-180' : ''}`}/></button>
        {productsOpen && <div className="mt-1 grid gap-3 rounded-xl bg-gray-50 p-3 md:absolute md:left-0 md:top-full md:z-50 md:mt-0 md:w-64 md:border md:border-gray-100 md:bg-white md:shadow-xl">
          <div><p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Danh mục</p><button onClick={() => selectCategory([], 'catalog')} className="block w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-red-600">Tất cả sản phẩm</button>{shopCategories.map(category => <button key={category.id} onClick={() => { setFilters({ category: [String(category.id)] }); setProductsOpen(false); setMobileOpen(false); }} className="block w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-red-600">{category.name}</button>)}</div>
          <div className="border-t border-gray-200 pt-2"><p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Thương hiệu</p><div className="grid grid-cols-3 gap-1">{brandOptions.map(brand => <button key={brand} onClick={() => selectBrand(brand)} className="rounded-lg px-2 py-2 text-center text-xs font-semibold text-gray-600 hover:bg-red-50 hover:text-red-600">{brand}</button>)}</div></div>
        </div>}
      </div>
      <button onClick={() => { setPage('news'); setMobileOpen(false); setProductsOpen(false); }} className={`rounded-lg px-3 py-2 text-left text-sm font-semibold transition md:py-3 ${page === 'news' ? 'bg-red-50 text-red-600' : 'text-gray-600 hover:bg-gray-50 hover:text-red-600'}`}>Tin tức</button>
      <button onClick={() => { setPage('about'); setMobileOpen(false); setProductsOpen(false); }} className={`rounded-lg px-3 py-2 text-left text-sm font-semibold transition md:py-3 ${page === 'about' ? 'bg-red-50 text-red-600' : 'text-gray-600 hover:bg-gray-50 hover:text-red-600'}`}>About Us</button>
      <div className="hidden items-center gap-1.5 text-xs font-semibold text-emerald-700 md:ml-auto md:flex"><ShieldCheck size={15} /> Hóa đơn & tem truy xuất rõ ràng</div>
    </div></nav></header>
  </>;
}

function Breadcrumb({ children, onHome }) { return <div className="flex items-center gap-2 text-xs text-gray-400"><button onClick={onHome} className="inline-flex items-center gap-1 hover:text-red-600"><Home size={13} /> Trang chủ</button><ChevronRight size={13} /><span className="text-gray-600">{children}</span></div>; }

function ProductCard({ product, onAdd, onDetail }) {
  return <article className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-red-100 hover:shadow-xl hover:shadow-gray-200/70"><div className={`relative grid aspect-[1.18/1] place-items-center overflow-hidden bg-gradient-to-br ${product.color}`}><span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-gray-600 shadow-sm">{product.tag}</span><button className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-gray-400 hover:text-red-500" aria-label="Yêu thích"><Heart size={16} /></button><button onClick={() => onDetail(product)} className="absolute inset-0 flex items-center justify-center px-5 pb-4 pt-11"><ProductImage product={product} className="h-full w-full object-contain object-center mix-blend-multiply transition-transform duration-500 group-hover:scale-105" /></button></div><div className="p-4"><p className="mb-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-red-600">{product.brand}</p><button onClick={() => onDetail(product)} className="line-clamp-1 text-left text-sm font-bold text-gray-900 hover:text-red-600">{product.name}</button><div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded-md bg-red-50 px-2 py-1 text-[10px] font-semibold text-red-600">{product.kind || 'Dầu nhớt'}</span>{product.grade !== '—' && <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-600">{product.grade}</span>}<span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-600">{product.volume}</span></div><p className="mt-3 text-[11px] text-gray-500">{product.spec}</p><div className="mt-3 flex items-end justify-between gap-2"><div><b className="block text-base font-extrabold text-gray-900">{formatPrice(product.price)}</b>{product.oldPrice && <del className="text-xs text-gray-400">{formatPrice(product.oldPrice)}</del>}</div><button onClick={() => onAdd(product)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-600 text-white transition hover:bg-red-700" title="Thêm vào giỏ"><Plus size={18} /></button></div></div></article>;
}

function FilterGroup({ title, options, selected = [], onToggle }) { return <div className="border-b border-gray-100 py-4 last:border-0"><h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-800">{title}</h3><div className="space-y-2.5">{options.map(option => <label key={option} className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600"><input type="checkbox" checked={(selected || []).includes(option)} onChange={() => onToggle(option)} className="h-4 w-4 rounded border-gray-300 accent-red-600" />{option}</label>)}</div></div>; }

function Catalog({ visibleProducts, brandOptions, gradeOptions, filters, setFilters, onAdd, onDetail, query, setQuery }) {
  const [sort, setSort] = useState('Nổi bật');
  const [filterOpen, setFilterOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const heroSlides = [
    { image: '13065690.jpg', eyebrow: 'Chất lượng chính hãng', title: 'Bảo vệ động cơ.', highlight: 'Vững mọi hành trình.', body: 'Dầu nhớt chính hãng từ các thương hiệu hàng đầu. Chọn đúng nhớt, xe bền hơn mỗi ngày.', action: 'Khám phá sản phẩm' },
    { image: '10490621.jpg', eyebrow: 'Chọn đúng theo loại xe', title: 'Tìm loại nhớt phù hợp.', highlight: 'Dễ dàng hơn bao giờ hết.', body: 'Lọc sản phẩm theo xe máy, ô tô, thương hiệu và cấp độ nhớt chỉ với vài thao tác.', action: 'Xem danh mục' },
    { image: '13065696.jpg', eyebrow: 'Thông tin minh bạch', title: 'Đọc kỹ thông số.', highlight: 'Mua hàng an tâm.', body: 'Tra cứu cấp nhớt, tiêu chuẩn và xuất xứ trên từng sản phẩm trước khi đặt hàng.', action: 'Xem sản phẩm nổi bật' },
  ];
  const activeHero = heroSlides[heroSlide];
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setHeroSlide(index => (index + 1) % heroSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroSlide, heroSlides.length]);
  const toggle = (key, value) => setFilters(f => { const values = f[key] || []; return { ...f, [key]: values.includes(value) ? values.filter(x => x !== value) : [...values, value] }; });
  const sorted = useMemo(() => [...visibleProducts].sort((a,b) => sort === 'Giá thấp đến cao' ? a.price-b.price : sort === 'Giá cao đến thấp' ? b.price-a.price : 0), [visibleProducts, sort]);
  const sidebar = <><FilterGroup title="Loại sản phẩm" options={['Dầu nhớt','Dung dịch','Phụ kiện']} selected={filters.kind} onToggle={v => toggle('kind',v)} /><FilterGroup title="Thương hiệu" options={brandOptions} selected={filters.brand} onToggle={v => toggle('brand',v)} /><FilterGroup title="Loại xe" options={['Xe ga','Xe số','Ô tô']} selected={filters.type} onToggle={v => toggle('type',v)} /><FilterGroup title="Cấp độ nhớt" options={gradeOptions} selected={filters.grade} onToggle={v => toggle('grade',v)} /></>;
  return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9"><Breadcrumb onHome={() => navigate(shopPaths.home)}>{query ? `Kết quả tìm kiếm: ${query}` : 'Sản phẩm xe máy & ô tô'}</Breadcrumb>
    <section className="relative left-1/2 mt-5 min-h-[390px] w-screen -translate-x-1/2 overflow-hidden bg-gray-950 py-8 text-white sm:min-h-[450px] sm:py-11"><img
      src={import.meta.env.BASE_URL + 'banners/' + activeHero.image}
      alt=""
      fetchPriority={heroSlide === 0 ? 'high' : 'auto'}
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-[65%_58%] lg:w-[75%]"
    /><div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/85 to-gray-950/40 md:via-gray-950/70 md:to-gray-950/15"/><div className="relative mx-auto flex min-h-[340px] max-w-7xl items-center justify-between px-4 pb-12 sm:min-h-[390px] sm:px-6"><div className="max-w-2xl"><span className="inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-red-300"><Sparkles size={12}/>{activeHero.eyebrow}</span><h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">{activeHero.title}<br/><span className="text-red-500">{activeHero.highlight}</span></h1><p className="mt-3 max-w-xl text-sm leading-6 text-gray-300">{activeHero.body}</p><button onClick={() => document.getElementById('product-list')?.scrollIntoView({ behavior: 'smooth' })} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-950/30 hover:bg-red-500">{activeHero.action}<ArrowRight size={16}/></button></div><div className="absolute bottom-2 right-4 flex items-center gap-2 rounded-xl border border-white/15 bg-gray-950/65 px-2.5 py-2 backdrop-blur sm:bottom-4 sm:right-6 sm:gap-3 sm:px-4"><ShieldCheck className="shrink-0 text-emerald-400" size={20}/><div><b className="block text-xs">An tâm chính hãng</b><small className="text-[10px] text-gray-400">Nguồn gốc minh bạch</small></div></div><div className="absolute bottom-2 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/20 p-1.5 backdrop-blur sm:bottom-4 sm:left-6"><button onClick={() => setHeroSlide(index => (index + heroSlides.length - 1) % heroSlides.length)} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Banner trước"><ChevronLeft size={18}/></button>{heroSlides.map((item,index)=><button key={item.eyebrow} onClick={() => setHeroSlide(index)} className={`h-2 rounded-full transition-all ${heroSlide===index?'w-6 bg-red-500':'w-2 bg-white/40 hover:bg-white/70'}`} aria-label={`Chuyển đến banner ${index+1}`} aria-current={heroSlide===index?'true':undefined}/>)}<button onClick={() => setHeroSlide(index => (index + 1) % heroSlides.length)} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Banner tiếp theo"><ChevronRight size={18}/></button></div></div></section>
    <section id="product-list" className="mt-9"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-red-600">Lựa chọn cho động cơ</p><h2 className="mt-1 text-2xl font-black tracking-tight text-gray-900">Sản phẩm nổi bật</h2>{(query.trim() || filters.brand.length > 0 || filters.type.length > 0 || filters.grade.length > 0 || filters.kind.length > 0 || filters.category.length > 0) && <p className="mt-1 text-sm text-gray-500">Tìm thấy <b className="text-gray-800">{sorted.length}</b> sản phẩm phù hợp</p>}</div><div className="flex items-center gap-2"><button onClick={() => setFilterOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-semibold md:hidden"><SlidersHorizontal size={16} /> Bộ lọc</button><label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-600"><span className="hidden sm:inline">Sắp xếp:</span><select value={sort} onChange={e => setSort(e.target.value)} className="bg-transparent font-semibold outline-none"><option>Nổi bật</option><option>Giá thấp đến cao</option><option>Giá cao đến thấp</option></select></label></div></div>
      <div className="grid gap-5 md:grid-cols-[220px_1fr] lg:grid-cols-[240px_1fr]"><aside className="hidden self-start rounded-2xl border border-gray-100 bg-white p-4 md:block"><div className="mb-2 flex items-center justify-between"><b className="text-sm">Bộ lọc</b><button onClick={() => setFilters({brand:[],type:[],grade:[],kind:[]})} className="text-[11px] font-semibold text-red-600">Xóa lọc</button></div>{sidebar}</aside><div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">{sorted.map(p => <ProductCard key={p.id} product={p} onAdd={onAdd} onDetail={onDetail} />)}{sorted.length === 0 && <div className="col-span-full rounded-2xl bg-gray-50 py-16 text-center"><Search className="mx-auto text-gray-300" size={30} /><p className="mt-3 font-semibold">Chưa tìm thấy sản phẩm phù hợp</p><button onClick={() => setFilters({brand:[],type:[],grade:[],kind:[]})} className="mt-2 text-sm font-semibold text-red-600">Xóa bộ lọc</button></div>}</div></div>
    </section>
    {filterOpen && <div className="fixed inset-0 z-50 bg-gray-900/40 md:hidden" onClick={() => setFilterOpen(false)}><div className="absolute bottom-0 left-0 right-0 rounded-t-2xl bg-white p-5" onClick={e => e.stopPropagation()}><div className="mb-2 flex items-center justify-between"><b>Bộ lọc sản phẩm</b><button onClick={() => setFilterOpen(false)} aria-label="Đóng"><X size={20}/></button></div>{sidebar}<button onClick={() => setFilterOpen(false)} className="mt-3 w-full rounded-xl bg-red-600 py-3 font-bold text-white">Xem {sorted.length} sản phẩm</button></div></div>}
  </main>;
}

function Detail({ product, onAdd, onBack }) {
  const [qty, setQty] = useState(1);
  return <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9"><Breadcrumb onHome={onBack}>Chi tiết sản phẩm</Breadcrumb><button onClick={onBack} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-red-600"><ChevronLeft size={17}/> Quay lại danh sách</button>
    <div className="mt-4 grid gap-7 lg:grid-cols-2 lg:gap-12"><div className={`relative h-80 self-start overflow-hidden rounded-2xl bg-gradient-to-br ${product.color} sm:min-h-[480px}`}><span className="absolute left-5 top-5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-red-600 shadow-sm">{product.tag}</span><div className="absolute inset-x-6 bottom-6 top-14 flex items-center justify-center"><ProductImage product={product} className="h-full w-full min-h-0 min-w-0 object-contain object-center mix-blend-multiply" /></div></div><div className="py-1"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-red-600"><BadgeCheck size={15}/> {product.brand} chính hãng</div><h1 className="mt-3 text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">{product.name}</h1><p className="mt-3 text-sm leading-6 text-gray-500">Dầu nhớt hiệu suất cao giúp bảo vệ động cơ, giảm mài mòn và duy trì khả năng vận hành ổn định.</p><div className="mt-5 flex items-center gap-3"><b className="text-3xl font-black text-red-600">{formatPrice(product.price)}</b>{product.oldPrice && <del className="text-sm text-gray-400">{formatPrice(product.oldPrice)}</del>}</div><div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/> Còn hàng · Sẵn sàng giao</div><div className="mt-6 flex flex-wrap items-center gap-3"><div className="inline-flex items-center rounded-xl border border-gray-200"><button onClick={() => setQty(Math.max(1,qty-1))} className="p-3 text-gray-500 hover:text-red-600" aria-label="Giảm số lượng"><Minus size={16}/></button><span className="min-w-9 text-center text-sm font-bold">{qty}</span><button onClick={() => setQty(qty+1)} className="p-3 text-gray-500 hover:text-red-600" aria-label="Tăng số lượng"><Plus size={16}/></button></div><button onClick={() => onAdd(product,qty)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-200 transition hover:bg-red-700"><ShoppingCart size={18}/> Thêm vào giỏ hàng</button></div><div className="mt-6 grid grid-cols-2 gap-3"><div className="flex gap-2 rounded-xl bg-gray-50 p-3"><ShieldCheck className="shrink-0 text-emerald-600" size={18}/><span className="text-xs font-medium leading-5 text-gray-600">Cam kết chính hãng<br/><b className="text-gray-800">Đổi trả nếu phát hiện giả</b></span></div><div className="flex gap-2 rounded-xl bg-gray-50 p-3"><Truck className="shrink-0 text-red-600" size={18}/><span className="text-xs font-medium leading-5 text-gray-600">Giao hàng nhanh<br/><b className="text-gray-800">Toàn quốc 1–3 ngày</b></span></div></div><div className="mt-7 overflow-hidden rounded-2xl border border-gray-200"><div className="bg-gray-50 px-4 py-3 text-sm font-bold">Thông số kỹ thuật & nguồn gốc</div><dl className="divide-y divide-gray-100 px-4">{[['Thương hiệu',product.brand],['Nhóm sản phẩm',product.kind || 'Dầu nhớt'],['Cấp độ nhớt',product.grade],['Dung tích',product.volume],['Tiêu chuẩn',product.spec],['Loại xe phù hợp',product.type],['Xuất xứ',product.origin],['Tình trạng', 'Mới 100% · Có tem truy xuất']].map(([k,v])=><div key={k} className="flex justify-between gap-4 py-3 text-xs sm:text-sm"><dt className="text-gray-500">{k}</dt><dd className="text-right font-semibold text-gray-800">{v}</dd></div>)}</dl></div></div></div>
  </main>;
}

function Cart({ cart, onCartChange, cartState, onShop, onPlaceOrder, onLogin, customer, checkingSession, placingOrder, checkoutError }) {
  const subtotal = cart.reduce((sum,item) => sum + item.price*item.qty, 0);
  const cartLocked = cartState.unavailable || placingOrder;
  const [form,setForm] = useState({name:'',phone:'',address:'',paymentMethod:'COD'});
  useEffect(() => {
    if (!customer) return;
    setForm(current => ({
      ...current,
      name: customer.full_name || customer.fullName || current.name,
      phone: customer.phone || current.phone,
      address: customer.address || current.address,
    }));
  }, [customer]);
  const inputClass = 'mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-red-300 focus:ring-4 focus:ring-red-50';
  return <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"><Breadcrumb onHome={onShop}>Giỏ hàng & thanh toán</Breadcrumb><div className="mt-5"><h1 className="text-2xl font-black text-gray-900 sm:text-3xl">Giỏ hàng của bạn</h1><p className="mt-1 text-sm text-gray-500">Kiểm tra sản phẩm và thông tin giao hàng trước khi đặt.</p></div>{cartState.error && <p role="alert" className="mt-4 text-sm text-red-700">{cartState.error}</p>}{cartState.notice && <p role="status" className="mt-4 text-sm text-amber-800">{cartState.notice}</p>}{cartState.loading ? <p role="status" className="mt-4 text-sm text-gray-500">Đang tải giỏ hàng…</p> : cartState.loadFailed ? <button type="button" onClick={cartState.reload} className="mt-4 font-semibold text-red-700">Tải lại giỏ hàng</button> : cart.length===0 ? <div className="mt-8 rounded-2xl bg-gray-50 px-5 py-16 text-center"><ShoppingBag className="mx-auto text-gray-300" size={42}/><h2 className="mt-4 text-lg font-bold">Giỏ hàng đang trống</h2><p className="mt-1 text-sm text-gray-500">Khám phá các sản phẩm dầu nhớt chính hãng.</p><button onClick={onShop} className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white">Tiếp tục mua sắm</button></div> : <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_380px]"><div className="space-y-3">{cart.map(item=><div key={item.id} className="flex gap-3 rounded-2xl border border-gray-100 p-3 sm:gap-4 sm:p-4"><div className={`grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${item.color} sm:h-28 sm:w-28`}><ProductImage product={item} className="h-[85%] w-[85%] object-contain object-center mix-blend-multiply"/></div><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-red-600">{item.brand}</p><h3 className="mt-1 line-clamp-2 text-sm font-bold text-gray-900">{item.name}</h3><p className="mt-1 text-xs text-gray-500">{item.grade} · {item.volume}</p><b className="mt-2 block text-sm text-gray-900">{formatPrice(item.price)}</b><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><CartQuantity item={item} disabled={cartLocked} onChange={onCartChange} /><button disabled={cartLocked} onClick={() => onCartChange('DELETE',item)} className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-red-600"><Trash2 size={14}/> Xóa</button></div></div></div>)}<button onClick={onShop} className="inline-flex items-center gap-1 pt-2 text-sm font-semibold text-red-600"><ChevronLeft size={16}/> Tiếp tục mua sắm</button></div>
      <div className="space-y-4">{checkingSession ? (
        <p role="status" className="rounded-2xl bg-gray-50 p-5 text-sm text-gray-600">Đang kiểm tra phiên đăng nhập…</p>
      ) : customer?.role !== 'CUSTOMER' ? (
        <section className="rounded-2xl border border-red-100 bg-red-50 p-5" aria-labelledby="checkout-login-heading">
          <h2 id="checkout-login-heading" className="font-bold text-gray-900">Vui lòng đăng nhập để đặt hàng</h2>
          <p className="mt-2 text-sm text-gray-600">Sản phẩm trong giỏ vẫn được giữ khi bạn đăng nhập.</p>
          <button type="button" onClick={onLogin} className="mt-4 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700">Đăng nhập</button>
        </section>
      ) : <section className="rounded-2xl border border-gray-100 p-5"><h2 className="text-base font-bold">Thông tin giao hàng</h2><p className="mt-1 text-xs text-gray-500">Nhân viên sẽ liên hệ xác nhận đơn.</p><form onSubmit={e=>{e.preventDefault();onPlaceOrder(form);}} className="mt-4 space-y-3"><label className="block text-xs font-semibold text-gray-700">Họ và tên<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Nguyễn Văn A" className={inputClass}/></label><label className="block text-xs font-semibold text-gray-700">Số điện thoại<input required type="tel" pattern="[0-9+\s()-]{9,15}" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="0901 234 567" className={inputClass}/></label><label className="block text-xs font-semibold text-gray-700">Địa chỉ nhận hàng<textarea required rows="2" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} placeholder="Số nhà, đường, phường/xã..." className={inputClass}/></label>
              <fieldset disabled={placingOrder} className="space-y-2 border-t border-gray-100 pt-4">
                <legend className="pr-2 text-sm font-bold text-gray-900">Phương thức thanh toán</legend>
                {[
                  ['COD', 'Thanh toán khi nhận hàng (COD)', 'Trả tiền khi đơn hàng được giao.'],
                  ['BANK_TRANSFER', 'Chuyển khoản ngân hàng', 'Đặt đơn trước. Chờ cửa hàng xác nhận và gửi thông tin chuyển khoản.'],
                ].map(([value, label, description]) => (
                  <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${form.paymentMethod === value ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={value}
                      checked={form.paymentMethod === value}
                      onChange={() => setForm(current => ({ ...current, paymentMethod: value }))}
                      className="mt-1 accent-red-600"
                    />
                    <span>
                      <span className="block font-semibold text-gray-900">{label}</span>
                      <span className="mt-0.5 block text-xs text-gray-600">{description}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="border-t border-gray-100 pt-4"><div className="flex justify-between text-sm text-gray-500"><span>Tạm tính ({cart.reduce((n,i)=>n+i.qty,0)} sản phẩm)</span><span>{formatPrice(subtotal)}</span></div><div className="mt-2 flex justify-between text-sm text-gray-500"><span>Phí giao hàng</span><span className="font-semibold text-emerald-600">Miễn phí</span></div><div className="mt-4 flex justify-between border-t border-gray-100 pt-4 text-base font-bold"><span>Tổng cộng</span><span className="text-xl text-red-600">{formatPrice(subtotal)}</span></div></div><button disabled={cartLocked} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-100 hover:bg-red-700"><Check size={17}/> {placingOrder ? 'Đang đặt hàng…' : 'Xác nhận đặt hàng'}</button>{checkoutError && <p role="alert" className="text-sm text-red-600">{checkoutError}</p>}<p className="text-center text-[10px] text-gray-400">Bằng việc đặt hàng, bạn đồng ý với chính sách mua hàng.</p></form></section>}<div className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800"><ShieldCheck size={16} className="mt-0.5 shrink-0"/>Thanh toán an toàn · Hỗ trợ kiểm tra hàng trước khi nhận</div></div></div>}</main>;
}

function StatusBadge({ status }) { const style = (status==='Hoàn thành' || status==='Đã hoàn thành') ? 'bg-emerald-50 text-emerald-700' : status==='Đang giao' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'; return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold sm:text-xs ${style}`}><span className="h-1.5 w-1.5 rounded-full bg-current"/>{status}</span>; }

function Dashboard({ tab, customer, orders, ordersLoading, ordersError, onOrderUpdate, setPage, onLogout, onProfileSave }) {
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const tabs = [{id:'orders',label:'Lịch sử đơn hàng',icon:ClipboardList},{id:'profile',label:'Thông tin cá nhân',icon:UserRound}];
  return <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"><Breadcrumb onHome={() => setPage('catalog')}>Tài khoản của tôi</Breadcrumb><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-red-600">Khu vực khách hàng</p><h1 className="mt-1 text-2xl font-black text-gray-900 sm:text-3xl">Xin chào, {customer.full_name} 👋</h1><p className="mt-1 text-sm text-gray-500">Quản lý thông tin và theo dõi đơn hàng của bạn.</p></div><div className="flex flex-wrap items-center gap-2"><div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><ShieldCheck size={15}/> Tài khoản khách hàng</div><button type="button" onClick={onLogout} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"><LogOut size={16}/> Đăng xuất</button></div></div><div className="mt-7 grid gap-5 md:grid-cols-[240px_1fr]"><aside className="h-fit rounded-2xl border border-gray-100 p-3"><div className="flex items-center gap-3 border-b border-gray-100 px-2 pb-4 pt-2"><div className="grid h-11 w-11 place-items-center rounded-full bg-red-100 font-bold text-red-700">{customer.full_name?.charAt(0)}</div><div><b className="block text-sm">{customer.full_name}</b><span className="text-xs text-gray-400">Khách hàng thân thiết</span></div></div><div className="mt-2 flex gap-2 overflow-x-auto md:flex-col">{tabs.map(t=><button key={t.id} onClick={()=>setPage(t.id === 'profile' ? 'profile' : 'dashboard')} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold ${tab===t.id?'bg-red-50 text-red-600':'text-gray-500 hover:bg-gray-50'}`}><t.icon size={17}/>{t.label}</button>)}</div></aside><section className="min-w-0 rounded-2xl border border-gray-100 p-4 sm:p-6">{tab==='orders'?<><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Đơn hàng của tôi</h2><p className="mt-1 text-xs text-gray-500">Theo dõi các đơn hàng gần đây</p></div><span className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-600">{orders.length} đơn</span></div><div className="mt-5 space-y-3">{ordersLoading && <p role="status" className="text-sm text-gray-500">Đang tải đơn hàng…</p>}{ordersError && <p role="alert" className="text-sm text-red-600">{ordersError}</p>}{!ordersLoading && !ordersError && orders.length === 0 && <p className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">Bạn chưa có đơn hàng nào.</p>}{orders.map(o=><article key={o.id} className="rounded-xl border border-gray-100 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Mã đơn hàng</p><b className="mt-1 block text-sm text-gray-900">{o.orderCode}</b></div><div className="flex flex-wrap gap-2"><StatusBadge status={o.status}/>{o.cancellationRequested && o.status !== 'Đã hủy' && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Chờ xác nhận hủy</span>}</div></div><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3"><span className="text-xs text-gray-500">Ngày đặt: <b className="text-gray-700">{o.date}</b></span><span className="text-xs text-gray-500">Tổng tiền: <b className="text-base text-red-600">{formatPrice(o.total)}</b></span><button type="button" aria-expanded={expandedOrderId === o.id} aria-controls={expandedOrderId === o.id ? 'customer-order-details' : undefined} onClick={() => setExpandedOrderId(current => current === o.id ? null : o.id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">{expandedOrderId === o.id ? 'Ẩn chi tiết' : 'Xem chi tiết'}</button></div>{expandedOrderId === o.id && <div id="customer-order-details"><CustomerOrderDetails key={o.id} orderId={o.id} token={getCustomerToken()} onOrderUpdate={onOrderUpdate} /></div>}</article>)}</div></>:<CustomerProfile customer={customer} onSave={onProfileSave} />}</section></div></main>;
}

function About({ setPage }) {
  const [slide, setSlide] = useState(0);
  const slides = [
    { label: 'Về Lube Center', title: 'Chọn đúng dầu nhớt,', highlight: 'an tâm trên mọi hành trình.', body: 'Lube Center giúp bạn tìm hiểu và lựa chọn dầu nhớt động cơ phù hợp thông qua thông tin sản phẩm rõ ràng, bộ lọc dễ dùng và công cụ tư vấn nhanh.', action: 'Xem sản phẩm' },
    { label: 'Thông tin minh bạch', title: 'Hiểu rõ sản phẩm,', highlight: 'lựa chọn tự tin hơn.', body: 'Tra cứu thương hiệu, cấp độ nhớt, dung tích và xuất xứ ngay trên từng trang sản phẩm trước khi quyết định mua.', action: 'Khám phá danh mục' },
    { label: 'Đồng hành cùng bạn', title: 'Chăm sóc động cơ,', highlight: 'bắt đầu từ lựa chọn đúng.', body: 'Dùng bộ lọc và trợ lý tư vấn để tìm gợi ý theo loại xe, sau đó đối chiếu với sách hướng dẫn sử dụng của nhà sản xuất.', action: 'Tìm dầu phù hợp' },
  ];
  const currentSlide = slides[slide];
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setSlide(index => (index + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, [slide, slides.length]);
  const values = [
    { icon: ShieldCheck, title: 'Nguồn gốc rõ ràng', body: 'Thông tin thương hiệu, cấp nhớt và xuất xứ được trình bày để khách hàng dễ kiểm tra.' },
    { icon: CircleHelp, title: 'Tư vấn dễ hiểu', body: 'Hỗ trợ chọn sản phẩm theo loại xe và thông số trong sách hướng dẫn sử dụng.' },
    { icon: Truck, title: 'Mua sắm thuận tiện', body: 'Tìm kiếm, lọc sản phẩm và theo dõi đơn hàng ngay trên cùng một giao diện.' },
  ];
  return <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"><Breadcrumb onHome={() => setPage('catalog')}>Giới thiệu</Breadcrumb>
    <section className="relative mt-5 min-h-[350px] overflow-hidden rounded-2xl bg-gray-950 px-6 py-10 text-white sm:min-h-[390px] sm:px-10 sm:py-14"><div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[36px] border-red-600/20"/><div className="pointer-events-none absolute right-10 top-10 h-44 w-44 rounded-full bg-red-600/10 blur-3xl"/><div className="relative max-w-2xl pb-12"><p className="text-xs font-bold uppercase tracking-[.2em] text-red-400">{currentSlide.label}</p><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{currentSlide.title}<br/><span className="text-red-500">{currentSlide.highlight}</span></h1><p className="mt-4 max-w-2xl text-sm leading-6 text-gray-300">{currentSlide.body}</p><button onClick={() => setPage('catalog')} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700">{currentSlide.action} <ArrowRight size={16}/></button></div><div className="absolute bottom-5 right-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/20 p-1.5 backdrop-blur sm:bottom-7 sm:right-8"><button onClick={() => setSlide(index => (index + slides.length - 1) % slides.length)} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Banner trước"><ChevronLeft size={18}/></button>{slides.map((item,index)=><button key={item.label} onClick={() => setSlide(index)} className={`h-2 rounded-full transition-all ${slide===index?'w-6 bg-red-500':'w-2 bg-white/40 hover:bg-white/70'}`} aria-label={`Chuyển đến banner ${index+1}`} aria-current={slide===index?'true':undefined}/>)}<button onClick={() => setSlide(index => (index + 1) % slides.length)} className="grid h-9 w-9 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Banner tiếp theo"><ChevronRight size={18}/></button></div></section>
    <section className="mt-10"><p className="text-xs font-bold uppercase tracking-[.18em] text-red-600">Điều chúng tôi ưu tiên</p><h2 className="mt-1 text-2xl font-black text-gray-900">Mua hàng rõ ràng, chọn nhớt tự tin</h2><div className="mt-5 grid gap-4 sm:grid-cols-3">{values.map(({icon:Icon,title,body})=><article key={title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600"><Icon size={21}/></span><h3 className="mt-4 font-bold text-gray-900">{title}</h3><p className="mt-2 text-sm leading-6 text-gray-500">{body}</p></article>)}</div></section>
    <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-gray-50 p-5 sm:flex-row sm:items-center sm:p-7"><div><h2 className="font-bold text-gray-900">Chưa biết xe mình cần loại nhớt nào?</h2><p className="mt-1 text-sm text-gray-500">Mở trợ lý tư vấn ở góc màn hình để xem gợi ý theo loại xe.</p></div><button onClick={() => setPage('catalog')} className="shrink-0 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-red-200 hover:text-red-600">Khám phá danh mục</button></section>
  </main>;
}

function News({ setPage, filter }) {
  const articles = [
    { category: 'Kiến thức', date: '07/11/2026', title: 'Cách đọc cấp độ nhớt trên chai dầu động cơ', summary: 'Tìm hiểu ý nghĩa các ký hiệu như 10W-40, 5W-30 và cách đối chiếu với khuyến nghị của nhà sản xuất xe.', tone: 'from-red-100 to-orange-50', mark: '10W · 40' },
    { category: 'Bảo dưỡng', date: '02/11/2026', title: 'Khi nào nên kiểm tra và thay dầu nhớt?', summary: 'Một số dấu hiệu thường gặp giúp bạn chủ động kiểm tra dầu và lịch bảo dưỡng định kỳ cho xe.', tone: 'from-blue-100 to-slate-50', mark: 'CARE' },
    { category: 'Hướng dẫn', date: '25/10/2026', title: 'Chọn dầu nhớt theo xe tay ga, xe số và ô tô', summary: 'Loại xe, tiêu chuẩn kỹ thuật và sách hướng dẫn sử dụng là những thông tin cần xem trước khi chọn nhớt.', tone: 'from-amber-100 to-yellow-50', mark: 'GUIDE' },
  ];
  const categories = ['Tất cả', 'Kiến thức', 'Bảo dưỡng', 'Hướng dẫn'];
  const category = categories.includes(filter) ? filter : 'Tất cả';
  const setCategory = value => navigate(value === 'Tất cả'
    ? shopPaths.news
    : shopPaths.news + '?' + new URLSearchParams({ category: value }), { scroll: false });
  const visible = category === 'Tất cả' ? articles : articles.filter(article => article.category === category);
  return <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10"><Breadcrumb onHome={() => setPage('catalog')}>Tin tức</Breadcrumb><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-red-600">Góc chia sẻ</p><h1 className="mt-1 text-3xl font-black tracking-tight text-gray-900">Tin tức & kiến thức</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">Thông tin cơ bản giúp bạn hiểu sản phẩm và chăm sóc động cơ tốt hơn.</p></div><div className="flex flex-wrap gap-2">{categories.map(item=><button key={item} onClick={()=>setCategory(item)} className={`rounded-full px-3 py-2 text-xs font-semibold ${category===item?'bg-red-600 text-white':'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600'}`}>{item}</button>)}</div></div>
    <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{visible.map((article,index)=><article key={article.title} className="overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"><div className={`relative grid h-44 place-items-center bg-gradient-to-br ${article.tone}`}><span className="text-4xl font-black tracking-tight text-gray-900/15">{article.mark}</span><span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold text-red-600">{article.category}</span></div><div className="p-5"><p className="text-[11px] text-gray-400">{article.date} · {index+3} phút đọc</p><h2 className="mt-2 text-lg font-bold leading-6 text-gray-900">{article.title}</h2><p className="mt-2 text-sm leading-6 text-gray-500">{article.summary}</p><button onClick={()=>setPage('catalog')} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700">Xem sản phẩm liên quan <ArrowRight size={14}/></button></div></article>)}</div>
    <div className="mt-8 rounded-2xl bg-gray-50 p-5 text-center"><p className="text-sm text-gray-600">Luôn kiểm tra sách hướng dẫn sử dụng để chọn đúng cấp nhớt và tiêu chuẩn cho xe.</p><button onClick={()=>setPage('catalog')} className="mt-3 text-sm font-bold text-red-600 hover:text-red-700">Tìm sản phẩm <ArrowRight className="ml-1 inline" size={15}/></button></div>
  </main>;
}

function Footer() { return <footer className="mt-12 bg-gray-950 text-gray-300"><div className="mx-auto grid max-w-7xl gap-8 px-4 py-9 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]"><div><div className="flex items-center gap-2 text-white"><span className="grid h-9 w-9 place-items-center rounded-lg bg-red-600"><Droplets size={19} fill="currentColor"/></span><b>LUBE<span className="text-red-500">CENTER</span></b></div><p className="mt-3 max-w-sm text-xs leading-5 text-gray-400">Đồng hành cùng động cơ của bạn bằng những sản phẩm dầu nhớt chính hãng, chất lượng và minh bạch nguồn gốc.</p></div><div><b className="text-sm text-white">Hỗ trợ khách hàng</b><p className="mt-3 text-xs leading-6 text-gray-400">Chính sách giao hàng<br/>Chính sách đổi trả<br/>Hướng dẫn chọn dầu nhớt</p></div><div><b className="text-sm text-white">Liên hệ</b><p className="mt-3 text-xs leading-6 text-gray-400">Hotline: 1900 6868<br/>Email: hello@lubecenter.vn<br/>TP. Hồ Chí Minh, Việt Nam</p></div></div><div className="border-t border-white/10 py-3 text-center text-[10px] text-gray-500">© 2026 Lube Center. Giao diện bản mẫu · Sản phẩm và đơn hàng dùng dữ liệu minh họa.</div></footer>; }

function Toast({ message, onClose }) { if(!message) return null; return <div className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"><Check size={17} className="text-emerald-400"/>{message}<button onClick={onClose} className="ml-2 text-gray-400 hover:text-white"><X size={15}/></button></div>; }

export default function App({ route }) {
  const productId = route.path.match(/^\/products\/(\d+)$/)?.[1];
  const routeName = Object.keys(shopPaths).find(name => shopPaths[name] === route.path);
  const page = productId ? 'detail' : routeName === 'home' || routeName === 'catalog' ? 'catalog'
    : route.path === '/account' ? 'dashboard' : routeName ?? 'not-found';
  const isHome = route.path === '/';
  const isAccount = page === 'dashboard' || page === 'profile';
  const isCheckoutAuth = page === 'checkout-login' || page === 'checkout-register';
  const isAuth = isCheckoutAuth || page === 'login' || page === 'register';
  const [catalogProducts,setCatalogProducts] = useState(products);
  const [catalogStatus, setCatalogStatus] = useState('loading');
  const [shopCategories, setShopCategories] = useState([]);
  const selectedProduct = catalogStatus === 'ready'
    ? catalogProducts.find(product => String(product.id) === productId)
    : undefined;
  const [orders,setOrders] = useState([]);
  const query = page === 'catalog' ? route.params.get('q') ?? '' : '';
  const filters = Object.fromEntries(filterKeys.map(key => [key, page === 'catalog' ? route.params.getAll(key) : []]));
  const setQuery = value => {
    const params = new URLSearchParams(page === 'catalog' ? route.params : undefined);
    if (value) params.set('q', value);
    else params.delete('q');
    navigate(params.size ? `/products?${params}` : '/products', { replace: route.path === '/products', scroll: page !== 'catalog' });
  };
  const setFilters = update => {
    const next = typeof update === 'function' ? update(filters) : update;
    const params = new URLSearchParams();
    if (typeof update === 'function' && query) params.set('q', query);
    for (const key of filterKeys) for (const value of next[key] || []) params.append(key, value);
    navigate(params.size ? `/products?${params}` : '/products', { scroll: typeof update !== 'function' });
  };
  const [toast,setToast] = useState('');
  const [cartOpen,setCartOpen] = useState(false);
  const [customer,setCustomer] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getCustomerToken()));
  useEffect(() => {
    if (checkingSession) return;
    if (!customer && isAccount) navigate(`/login?next=${encodeURIComponent(route.path === '/account' ? shopPaths.dashboard : route.path)}`, { replace: true });
    if (customer && isAuth) {
      const next = route.params.get('next');
      navigate(isCheckoutAuth ? shopPaths.cart : next === shopPaths.profile ? next : shopPaths.dashboard, { replace: true });
    }
  }, [checkingSession, customer, isAccount, isAuth, isCheckoutAuth, route.path, route.params]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const orderRequest = useRef(false);
  const updateOrderSummary = useCallback(updated => {
    setOrders(current => current.map(order => order.id === updated.id
      ? { ...order, status: updated.status, cancellationRequested: updated.cancellationRequested }
      : order));
  }, []);

  useEffect(() => {
    let active = true;
    setOrders([]);
    setOrdersError('');
    const token = getCustomerToken();
    if (!customer || !token || !isAccount) {
      setOrdersLoading(false);
      return;
    }
    setOrdersLoading(true);
    apiRequest('/orders', {}, token)
      .then(records => {
        if (!Array.isArray(records)) throw new Error('Dữ liệu đơn hàng không hợp lệ.');
        if (active) setOrders(records.map(order => ({
          id: order.id,
          orderCode: order.orderCode,
          date: new Date(order.orderDate).toLocaleDateString('vi-VN'),
          total: Number(order.totalAmount),
          status: order.status,
          cancellationRequested: order.cancellationRequested,
        })));
      })
      .catch(error => { if (active) setOrdersError(error.message); })
      .finally(() => { if (active) setOrdersLoading(false); });
    return () => { active = false; };
  }, [customer?.id, isAccount]);

  useEffect(() => {
    let active = true;
    const token = getCustomerToken();
    if (token) {
      apiRequest('/auth/me', {}, token)
        .then(profile => {
          if (active && profile?.role === 'CUSTOMER' && getCustomerToken() === token) setCustomer(profile);
        })
        .catch(() => {})
        .finally(() => { if (active) setCheckingSession(false); });
    } else {
      setCheckingSession(false);
    }
    return () => { active = false; };
  }, []);
  const saveCustomerProfile = async (body) => {
    const token = getCustomerToken();
    if (!token) throw new Error('Vui lòng đăng nhập lại để lưu thông tin.');
    const profile = await apiRequest('/auth/me', { method: 'PATCH', body }, token);
    if (getCustomerToken() !== token || profile?.id !== customer.id || profile.role !== 'CUSTOMER') {
      throw new Error('Không thể cập nhật thông tin. Vui lòng đăng nhập lại.');
    }
    setCustomer(profile);
  };
  const logoutCustomer = () => {
    ['lubeCenterCustomerToken', 'customerToken', 'accessToken', 'authToken'].forEach(key => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    ['lubeCenterCustomer', 'customerProfile'].forEach(key => localStorage.removeItem(key));
    setCustomer(null);
    navigate(shopPaths.home, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setToast('Bạn đã đăng xuất khỏi tài khoản.');
    window.setTimeout(() => setToast(''), 3000);
  };
  useEffect(() => {
    let active = true;
    const syncProducts = async () => {
      try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error(`Catalog API returned ${response.status}`);
        const records = await response.json();
        if (!active || !Array.isArray(records)) return;
        const defaults = new Map(products.map(product => [Number(product.id), product]));
        const latestProducts = records.map(record => {
          const fallback = defaults.get(Number(record.id)) || {};
          const vehicleTypes = record.type ? record.type.split(',').map(value => value.trim()) : undefined;
          return {
            ...fallback,
            ...record,
            id: Number(record.id),
            price: Number(record.discountPrice || record.price),
            oldPrice: record.discountPrice ? Number(record.price) : null,
            grade: record.grade || '—',
            volume: record.volume || '',
            brand: record.brand || 'Lube Center',
            type: record.type || '',
            vehicleTypes,
            kind: record.kind || fallback.kind || 'Dầu nhớt',
            color: fallback.color || 'from-gray-50 to-gray-100',
            tag: record.categoryName || fallback.tag || 'Chính hãng',
            spec: record.spec || '',
            origin: record.origin || '',
            image: record.image || '',
          };
        });
        setCatalogProducts(latestProducts);
        setCatalogStatus('ready');
      } catch (error) {
        if (active) setCatalogStatus(current => current === 'ready' ? current : 'error');
        console.warn('Could not load product catalog from backend:', error.message);
      }
    };
    const syncCategories = async () => {
      try {
        const records = await apiRequest('/categories', {}, null);
        if (active && Array.isArray(records)) setShopCategories(records);
      } catch (error) {
        console.warn('Could not load categories:', error.message);
      }
    };
    syncProducts();
    syncCategories();
    window.addEventListener('focus', syncCategories);
    window.addEventListener('focus', syncProducts);
    const refreshTimer = window.setInterval(syncProducts, 60_000);
    return () => {
      active = false;
      window.removeEventListener('focus', syncProducts);
      window.removeEventListener('focus', syncCategories);
      window.clearInterval(refreshTimer);
    };
  }, []);
  const brandOptions = [...new Set(catalogProducts.map(product => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const visibleProducts = catalogProducts.filter(p => (!filters.category.length || shopCategories.some(category => String(category.id) === String(p.categoryId) && filters.category.includes(String(category.id)))) && matchesProduct(p, query) && (!filters.brand.length || filters.brand.includes(p.brand)) && (!filters.type.length || (p.vehicleTypes ? filters.type.some(type => p.vehicleTypes.includes(type)) : filters.type.includes(p.type))) && (!filters.grade.length || filters.grade.includes(p.grade)) && (!filters.kind.length || filters.kind.includes(p.kind || 'Dầu nhớt')));
  const cartToken = customer?.role === 'CUSTOMER' ? getCustomerToken() : null;
  const cartState = useShoppingCart({ token: cartToken, checkingSession, catalogProducts, catalogReady: catalogStatus === 'ready', getToken: getCustomerToken });
  const { cart } = cartState;
  const count = cart.reduce((total, item) => total + item.qty, 0);
  const changeCart = async (method, product, quantity) => {
    if (orderRequest.current) return;
    const session = getCustomerToken();
    try {
      await cartState.mutate(method, product, quantity);
      if (getCustomerToken() !== session || method !== 'POST') return;
      setToast(`Đã thêm ${product.name} vào giỏ`);
    } catch (error) {
      if (getCustomerToken() !== session) return;
      setToast(error.message || 'Không thể cập nhật giỏ hàng.');
    }
    window.setTimeout(() => setToast(''), 3000);
  };
  const addToCart = (product, quantity = 1) => changeCart('POST', product, quantity);

  const goDetail = product => navigate(`/products/${product.id}` + (page === 'catalog' && route.params.size ? '?' + route.params.toString() : ''));
  const goPage = name => navigate(shopPaths[name]);
  const placeOrder = async form => {
    if (orderRequest.current || cartState.unavailable || !cart.length) return;
    const token = getCustomerToken();
    if (customer?.role !== 'CUSTOMER' || !token) {
      setCheckoutError('Vui lòng đăng nhập trước khi đặt hàng. Giỏ hàng của bạn vẫn được giữ.');
      return;
    }
    orderRequest.current = true;
    setPlacingOrder(true);
    setCheckoutError('');
    try {
      const order = await apiRequest('/orders', {
        method: 'POST',
        body: {
          items: cart.map(item => ({ productId: Number(item.id), quantity: item.qty })),
          receiverName: form.name.trim(),
          receiverPhone: form.phone.trim(),
          shippingAddress: form.address.trim(),
          paymentMethod: form.paymentMethod,
        },
      }, token);
      if (getCustomerToken() !== token) return;
      cartState.clearAfterOrder();
      setToast('Đặt hàng thành công: ' + order.orderCode);
      window.setTimeout(() => setToast(''), 3500);
      goPage('dashboard');
    } catch (error) {
      setCheckoutError(error.message || 'Không thể đặt hàng. Vui lòng thử lại.');
    } finally {
      orderRequest.current = false;
      setPlacingOrder(false);
    }
  };
  return <div className="min-h-screen bg-white"><Header page={page} isHome={isHome} setPage={goPage} setFilters={setFilters} count={count} query={query} setQuery={setQuery} onCart={()=>setCartOpen(true)} catalogProducts={catalogProducts} catalogStatus={catalogStatus} brandOptions={brandOptions} shopCategories={shopCategories} searchKey={route.path + route.params.toString()} onSearchSelect={goDetail} customer={customer} onLogout={logoutCustomer}/>{page==='catalog'&&<Catalog visibleProducts={visibleProducts} brandOptions={brandOptions} gradeOptions={[...new Set(catalogProducts.map(product => product.grade).filter(grade => grade && grade !== '—'))].sort()} filters={filters} setFilters={setFilters} onAdd={addToCart} onDetail={goDetail} query={query} setQuery={setQuery}/ >}{page==='detail'&&!selectedProduct&&<main className='mx-auto max-w-7xl p-6'><p>{catalogStatus === 'loading' ? 'Đang tải sản phẩm…' : catalogStatus === 'error' ? 'Không thể tải sản phẩm. Vui lòng tải lại trang.' : 'Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng bán.'}</p><button type='button' className='mt-3 font-semibold text-red-700' onClick={()=>goPage('catalog')}>Quay về cửa hàng</button></main>}{page==='detail'&&selectedProduct&&<Detail key={selectedProduct.id} product={selectedProduct} onAdd={addToCart} onBack={() => navigate(shopPaths.catalog + (route.params.size ? '?' + route.params.toString() : ''))}/ >}{page==='cart'&&<Cart cart={cart} onCartChange={changeCart} cartState={cartState} onShop={()=>goPage('catalog')} customer={customer} checkingSession={checkingSession} onLogin={() => { setCheckoutError(''); goPage('checkout-login'); }} onPlaceOrder={placeOrder} placingOrder={placingOrder} checkoutError={checkoutError}/ >}{(isAuth || isAccount) && checkingSession && <main className="p-8 text-center" role="status">Đang kiểm tra phiên đăng nhập…</main>}
    {isAuth && !checkingSession && !customer && <CustomerLogin
      key={page}
      register={page === 'register' || page === 'checkout-register'}
      onToggleMode={() => {
        const target = isCheckoutAuth
          ? (page === 'checkout-register' ? shopPaths['checkout-login'] : shopPaths['checkout-register'])
          : (page === 'register' ? shopPaths.login : shopPaths.register);
        navigate(target + (route.params.size ? '?' + route.params.toString() : ''));
      }}
      onLogin={setCustomer}
      onBack={() => goPage(isCheckoutAuth ? 'cart' : 'home')}
      backLabel={isCheckoutAuth ? 'Quay lại giỏ hàng' : undefined}
    />}
    {isAccount && customer && <Dashboard tab={page === 'profile' ? 'profile' : 'orders'} key={customer.id} customer={customer} orders={orders} ordersLoading={ordersLoading} ordersError={ordersError} onOrderUpdate={updateOrderSummary} setPage={goPage} onLogout={logoutCustomer} onProfileSave={saveCustomerProfile}/>}
    {page === 'not-found' && <main className="mx-auto max-w-7xl p-8"><h1 className="text-xl font-bold">Không tìm thấy trang</h1><a href="/" className="mt-3 inline-block text-red-700">Về trang chủ</a></main>}
    {page==='about'&&<About setPage={goPage}/ >}{page==='news'&&<News setPage={goPage} filter={route.params.get('category')} />}<Footer/><Toast message={toast} onClose={()=>setToast('')}/><ChatAssistant onAdd={addToCart} onDetail={goDetail}/>{cartOpen&&<div className="fixed inset-0 z-50 bg-gray-950/40" onClick={()=>setCartOpen(false)}><aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl" onClick={e=>e.stopPropagation()}><div className="flex items-center justify-between border-b border-gray-100 p-5"><div><h2 className="font-bold">Giỏ hàng của bạn</h2><p className="mt-0.5 text-xs text-gray-500">{count} sản phẩm</p></div><button onClick={()=>setCartOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-gray-100"><X size={18}/></button></div><div className="flex-1 space-y-3 overflow-y-auto p-4">{cartState.error && <p role="alert" className="mb-3 text-sm text-red-700">{cartState.error}</p>}{cartState.notice && <p role="status" className="mb-3 text-sm text-amber-800">{cartState.notice}</p>}{cartState.loading ? <p role="status" className="text-sm text-gray-500">Đang tải giỏ hàng…</p> : cartState.loadFailed ? <button type="button" onClick={cartState.reload} className="font-semibold text-red-700">Tải lại giỏ hàng</button> : cart.length===0?<div className="py-12 text-center text-sm text-gray-500">Giỏ hàng đang trống.</div>:cart.map(item=><div key={item.id} className="flex gap-3 rounded-xl border border-gray-100 p-3"><div className={`grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${item.color}`}><ProductImage product={item} className="h-[85%] w-[85%] object-contain mix-blend-multiply"/></div><div className="min-w-0 flex-1"><b className="line-clamp-1 text-sm">{item.name}</b><p className="mt-1 text-xs text-gray-500">{formatPrice(item.price)} / sản phẩm</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><CartQuantity item={item} disabled={cartState.unavailable || placingOrder} onChange={changeCart} /><b className="text-xs text-gray-900">{formatPrice(item.qty * item.price)}</b></div></div><button disabled={cartState.unavailable || placingOrder} onClick={()=>changeCart('DELETE',item)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-red-50 disabled:opacity-50" aria-label={`Xóa ${item.name}`}><Trash2 size={15} className="text-gray-400 hover:text-red-600"/></button></div>)}</div><div className="border-t border-gray-100 p-5"><div className="mb-4 flex justify-between text-sm font-bold"><span>Tạm tính</span><span className="text-red-600">{formatPrice(cart.reduce((n,p)=>n+p.price*p.qty,0))}</span></div><button onClick={()=>{setCartOpen(false);goPage('cart');}} disabled={!cart.length || cartState.unavailable || placingOrder} className="w-full rounded-xl bg-red-600 py-3.5 text-sm font-bold text-white disabled:bg-gray-300">Tiến hành thanh toán</button></div></aside></div>}</div>;
}
