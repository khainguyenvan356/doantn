import DeleteConfirmation from './DeleteConfirmation.jsx';
import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, FolderTree, LoaderCircle, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { apiRequest } from './api.js';

const emptyForm = { name: '', description: '', image: '' };

export default function CategoriesPage({ token }) {
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const records = await apiRequest('/admin/categories', {}, token);
      if (!Array.isArray(records)) throw new Error('Phản hồi danh mục không hợp lệ.');
      setCategories(records);
    } catch (err) {
      setError(err.message || 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  function openForm(category = null) {
    if (busy) return;
    setEditing(category || false);
    setForm(category ? { name: category.name || '', description: category.description || '', image: category.image || '' } : emptyForm);
    setError('');
    setNotice('');
  }

  async function saveCategory(event) {
    event.preventDefault();
    if (busy) return;
    const name = form.name.trim();
    if (name.length < 2) {
      setError('Tên danh mục cần ít nhất 2 ký tự.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const path = editing ? `/admin/categories/${editing.id}` : '/admin/categories';
      await apiRequest(path, { method: editing ? 'PATCH' : 'POST', body: JSON.stringify({ ...form, name }) }, token);
      setNotice(editing ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục mới.');
      setEditing(null);
      setForm(emptyForm);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Không thể lưu danh mục.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleCategory(category) {
    if (busy) return;
    const visible = !category.isActive;
    if (!visible && !window.confirm(`Ẩn danh mục “${category.name}” khỏi menu cửa hàng? Sản phẩm vẫn bán bình thường.`)) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await apiRequest(`/admin/categories/${category.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: visible }) }, token);
      setNotice(`Đã ${visible ? 'hiện lại' : 'ẩn'} danh mục “${category.name}”.`);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Không thể đổi trạng thái danh mục.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory() {
    if (busy || !pendingDelete) return;
    const category = pendingDelete;
    setBusy(true);
    setError('');
    setDeleteError('');
    setNotice('');
    try {
      await apiRequest(`/admin/categories/${category.id}`, { method: 'DELETE' }, token);
      setPendingDelete(null);
      setNotice(`Đã xóa danh mục “${category.name}”.`);
      await loadCategories();
    } catch (err) {
      setDeleteError(err.message || 'Không thể xóa danh mục.');
    } finally {
      setBusy(false);
    }
  }

  const filtered = categories.filter(category => `${category.name} ${category.description || ''}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));

  return <>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-semibold text-red-600">QUẢN LÝ CỬA HÀNG</p><h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900">Danh mục sản phẩm</h1><p className="mt-1 text-xs text-slate-500">Bấm vào một danh mục để sửa thông tin.</p></div>
      <button disabled={busy} onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-red-200 hover:bg-red-700"><Plus size={16} /> Thêm danh mục</button>
    </div>

    {notice && <p role="status" className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
    {pendingDelete && (
      <DeleteConfirmation title="Xác nhận xóa danh mục" busy={busy} error={deleteError}
        onCancel={() => setPendingDelete(null)} onConfirm={deleteCategory}>
        Xóa vĩnh viễn <strong>“{pendingDelete.name}”</strong>? Sản phẩm sẽ không bị xóa, nhưng sẽ không còn thuộc danh mục này.
      </DeleteConfirmation>
    )}
    {error && editing === null && <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button onClick={loadCategories} className="inline-flex shrink-0 items-center gap-1 font-bold"><RefreshCw size={14} /> Thử lại</button></div>}

    {editing !== null && <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/40 p-4" onMouseDown={event => { if (!busy && event.target === event.currentTarget) setEditing(null); }}>
      <form role="dialog" aria-modal="true" aria-labelledby="category-form-title" onSubmit={saveCategory} className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between"><div><h2 id="category-form-title" className="text-lg font-black text-slate-900">{editing ? 'Cập nhật danh mục' : 'Thêm danh mục'}</h2><p className="mt-1 text-xs text-slate-500">Thông tin sẽ được lưu vào cơ sở dữ liệu.</p></div><button type="button" disabled={busy} onClick={() => setEditing(null)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Đóng"><X size={18} /></button></div>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">{error}</p>}
        <label className="mb-4 block text-sm font-semibold text-slate-700">Tên danh mục <span className="text-red-600">*</span><input autoFocus required minLength={2} maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Ví dụ: Dầu nhớt xe máy" className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" /></label>
        <label className="mb-4 block text-sm font-semibold text-slate-700">Mô tả<textarea rows={3} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Mô tả ngắn về danh mục" className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" /></label>
        <label className="block text-sm font-semibold text-slate-700">Ảnh danh mục (URL)<input value={form.image} onChange={event => setForm({ ...form, image: event.target.value })} placeholder="https://..." className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10" /></label>
        <div className="mt-6 flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Hủy</button><button disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin" />}{busy ? 'Đang lưu…' : 'Lưu danh mục'}</button></div>
      </form>
    </div>}

    <section className="mt-5 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-100/60">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="relative min-w-[220px] flex-1 sm:max-w-sm"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm tên danh mục..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-red-300" /></div><span className="text-xs font-medium text-slate-500">{categories.length} danh mục</span></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left"><thead><tr className="border-y border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400"><th className="px-5 py-3.5">Tên danh mục</th><th className="px-4 py-3.5">Mô tả</th><th className="px-4 py-3.5">Trạng thái</th><th className="px-4 py-3.5 text-right">Thao tác</th></tr></thead>
          <tbody>
            {!loading && filtered.map(category => (
              <tr key={category.id} onClick={() => openForm(category)}
                className="cursor-pointer border-b border-slate-50 last:border-0 hover:bg-slate-50/60 focus-within:bg-slate-50/60">
                <th scope="row" className="px-5 py-4 text-left">
                  <div className="flex items-center gap-3">
                    {category.image ? <img src={category.image} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-slate-100 object-cover" />
                      : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><FolderTree size={18} /></span>}
                    <div>
                      <button type="button" aria-haspopup="dialog" disabled={busy}
                        onClick={event => { event.stopPropagation(); openForm(category); }}
                        className="text-left text-sm font-bold text-slate-800 hover:text-red-700 hover:underline">{category.name}</button>
                      <p className="mt-0.5 text-[10px] font-normal text-slate-400">Mã #{category.id}</p>
                    </div>
                  </div>
                </th>
                <td className="max-w-xs px-4 py-4 text-xs text-slate-500">{category.description || '—'}</td>
                <td className="px-4 py-4">
                  <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${category.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {category.isActive ? 'Đang hiển thị' : 'Đã ẩn'}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-1">
                    <button type="button" disabled={busy} onClick={event => { event.stopPropagation(); toggleCategory(category); }}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                      title={category.isActive ? 'Ẩn danh mục' : 'Hiện lại danh mục'}
                      aria-label={(category.isActive ? 'Ẩn ' : 'Hiện lại ') + category.name}>
                      {category.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button type="button" disabled={busy} aria-haspopup="dialog"
                      onClick={event => { event.stopPropagation(); setDeleteError(''); setPendingDelete(category); }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      aria-label={`Xóa danh mục ${category.name}`}><Trash2 size={16} aria-hidden="true" /> Xóa</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Đang tải danh mục…</div>}
        {!loading && filtered.length === 0 && <div className="p-12 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-slate-50 text-slate-400"><FolderTree size={20} /></span><p className="mt-3 text-sm font-semibold text-slate-700">{query ? 'Không tìm thấy danh mục phù hợp.' : 'Chưa có danh mục nào.'}</p><p className="mt-1 text-xs text-slate-400">Nhấn “Thêm danh mục” để bắt đầu.</p></div>}
      </div>
    </section>
  </>;
}
