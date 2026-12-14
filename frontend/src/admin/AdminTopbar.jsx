import { ExternalLink, LogOut, Menu } from 'lucide-react';

const actionClass = 'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 px-2.5 text-sm font-semibold text-gray-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 sm:px-3';

export default function AdminTopbar({ title, admin, menuOpen, onOpenMenu, onLogout }) {
  const displayName = admin.full_name?.trim() || admin.email || 'Quản trị viên';
  const initials = displayName.split(/\s+/).slice(0, 2)
    .map(word => word[0]).join('').toLocaleUpperCase('vi');

  return (
    <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between gap-3 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur sm:gap-5 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onOpenMenu} aria-label="Mở menu quản trị" aria-expanded={menuOpen} aria-controls="admin-sidebar" className={actionClass + ' lg:hidden'}>
          <Menu size={19} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="hidden text-xs font-medium text-gray-500 sm:block">Quản trị cửa hàng</p>
          <p className="truncate text-base font-bold text-gray-900 sm:text-lg" aria-current="page">{title}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <a href="/" target="_blank" rel="noopener" className={actionClass} aria-label="Xem cửa hàng (mở tab mới)" title="Xem cửa hàng">
          <ExternalLink size={16} aria-hidden="true" />
          <span className="hidden xl:inline">Xem cửa hàng</span>
        </a>
        <div className="flex items-center gap-2 border-l border-gray-200 pl-2 sm:pl-3">
          <div className="hidden min-w-0 items-center gap-2 sm:flex" title={admin.email || displayName}>
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-50 text-xs font-bold text-red-700">{initials}</span>
            <div className="hidden max-w-40 min-w-0 lg:block">
              <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
              <p className="text-xs text-gray-500">Quản trị viên</p>
            </div>
            <span className="sr-only lg:hidden">{displayName} · Quản trị viên</span>
          </div>
          <button type="button" onClick={onLogout} className={actionClass} aria-label="Đăng xuất" title="Đăng xuất">
            <LogOut size={16} aria-hidden="true" />
            <span className="hidden md:inline">Đăng xuất</span>
          </button>
        </div>
      </div>
    </header>
  );
}
