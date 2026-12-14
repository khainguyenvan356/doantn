import DeleteConfirmation from './DeleteConfirmation.jsx';
import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../data.js';
import ProductImage from '../ProductImage.jsx';
import { apiRequest } from './api.js';

const input = 'mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm';
const primary = 'rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50';
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const imageLimit = 2 * 1024 * 1024;

function isBackdrop(event) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right
    || event.clientY < top || event.clientY > bottom;
}

function imageUrl(value) {
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
const commonSpecs = [
  ['brand', 'Thương hiệu', 100],
  ['vehicleType', 'Loại xe phù hợp', 40, 'Ví dụ: Xe ga, Xe số, Ô tô'],
  ['origin', 'Xuất xứ', 120],
];
const specsByKind = {
  'Dầu nhớt': [
    ['viscosityGrade', 'Cấp độ nhớt', 32, 'Ví dụ: 10W-40'],
    ['capacity', 'Dung tích', 64, 'Ví dụ: 1 lít'],
    ['specification', 'Tiêu chuẩn dầu nhớt', 240, 'Ví dụ: API SN, JASO MA2'],
  ],
  'Dung dịch': [
    ['capacity', 'Dung tích', 64, 'Ví dụ: 500 ml'],
    ['specification', 'Tiêu chuẩn hoặc công dụng', 240, 'Ví dụ: DOT 4 hoặc làm mát động cơ'],
  ],
  'Phụ kiện': [
    ['capacity', 'Quy cách đóng gói', 64, 'Ví dụ: 1 chiếc hoặc 1 bộ'],
    ['specification', 'Kích thước hoặc khả năng tương thích', 240, 'Ví dụ: Dùng cho lọc dầu đường kính 65 mm'],
  ],
};

function SpecInput({ field: [name, label, maxLength, placeholder], value }) {
  return <label className="text-sm">{label}
    <input name={name} className={input} maxLength={maxLength} placeholder={placeholder} defaultValue={value ?? ''} />
  </label>;
}

const specKeys = { vehicleType: 'type', viscosityGrade: 'grade', capacity: 'volume', specification: 'spec' };
const specValue = (product, key) => product?.[specKeys[key] ?? key];

export default function AdminProductsPage({ token }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const formDialog = useRef(null);
  const startedOnBackdrop = useRef(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [kind, setKind] = useState('Dầu nhớt');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [imageSource, setImageSource] = useState('url');
  const [imageLink, setImageLink] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    if (showForm) formDialog.current?.showModal();
  }, [showForm]);

  useEffect(() => {
    if (imageSource === 'keep') {
      setPreview(editing?.image || '');
      return;
    }
    if (imageSource === 'url') {
      setPreview(imageUrl(imageLink));
      return;
    }
    const url = imageFile ? URL.createObjectURL(imageFile) : '';
    setPreview(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [imageSource, imageLink, imageFile, editing]);

  function openForm(product = null) {
    setSaveError('');
    setEditing(product);
    setKind(product?.kind || 'Dầu nhớt');
    setImageSource(product?.image ? 'keep' : 'url');
    setImageLink(imageUrl(product?.image || ''));
    setImageFile(null);
    setImageError('');
    setShowForm(true);
  }

  function chooseFile(event) {
    const file = event.target.files?.[0];
    setImageError('');
    setImageFile(null);
    if (!file) return;
    if (!imageTypes.includes(file.type) || file.size > imageLimit || !file.size) {
      setImageError('Chọn tệp JPG, PNG hoặc WebP có dung lượng tối đa 2 MB.');
      event.target.value = '';
      return;
    }
    setImageFile(file);
  }

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setLoading(true);
    setLoadError('');
    Promise.all([apiRequest('/products', options, token), apiRequest('/categories', options, token)])
      .then(([items, groups]) => {
        if (!Array.isArray(items) || !Array.isArray(groups)) throw new Error('Dữ liệu sản phẩm hoặc danh mục không hợp lệ.');
        if (controller.signal.aborted) return;
        setProducts(items);
        setCategories(groups);
      })
      .catch(error => { if (!controller.signal.aborted) setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, revision]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const read = key => String(fields.get(key) ?? '').trim();
    const name = read('name');
    const price = Number(read('price'));
    const discount = read('discountPrice');
    setSaveError('');
    if (name.length < 2) return setSaveError('Tên sản phẩm cần ít nhất 2 ký tự.');
    if (discount && Number(discount) > price) return setSaveError('Giá khuyến mãi không được cao hơn giá bán.');
    const url = imageSource === 'url' ? imageUrl(imageLink) : '';
    if (imageSource === 'url' && imageLink.trim() && !url) return setSaveError('URL ảnh phải bắt đầu bằng http:// hoặc https://.');
    if (imageSource === 'file' && !imageFile) return setSaveError('Vui lòng chọn ảnh hoặc chuyển về chế độ URL để bỏ qua ảnh.');

    const stockQuantity = Number(read('stockQuantity'));
    const product = {
      name, price, kind,
      stockQuantity: editing && Number(editing.stockQuantity) === stockQuantity ? undefined : stockQuantity,
      categoryId: read('categoryId') ? Number(read('categoryId')) : editing ? null : undefined,
      discountPrice: discount ? Number(discount) : editing ? null : undefined,
      image: imageSource === 'remove' ? null : url || undefined,
      description: read('description') || (editing ? null : undefined),
      ...Object.fromEntries(visibleSpecs.map(([key]) => [key, read(key) || (editing ? null : undefined)])),
    };
    if (editing && editing.kind !== kind && !visibleSpecs.some(([key]) => key === 'viscosityGrade')) {
      product.viscosityGrade = null;
    }
    let body = JSON.stringify(product);
    if (imageSource === 'file') {
      body = new FormData();
      for (const [key, value] of Object.entries(product)) {
        if (value !== undefined) body.append(key, value === null ? '' : String(value));
      }
      body.append('imageFile', imageFile);
    }

    setBusy(true);
    setNotice('');
    try {
      await apiRequest(editing ? `/admin/products/${editing.id}` : '/admin/products', {
        method: editing ? 'PATCH' : 'POST',
        body,
      }, token);
      setShowForm(false);
      if (!editing) {
        setSearch('');
        setCategory('');
      }
      setLoading(true);
      setNotice((editing ? 'Đã cập nhật sản phẩm: ' : 'Đã thêm sản phẩm: ') + name);
      setRevision(value => value + 1);
    } catch (error) {
      setSaveError(error.message === 'Dữ liệu đã tồn tại.' ? 'Tên sản phẩm đã tồn tại.' : error.message);
    } finally {
      setBusy(false);
    }
  }

  async function archive(product) {
    if (busy) return;
    setBusy(true);
    setDeleteError('');
    setNotice('');
    try {
      await apiRequest(`/admin/products/${product.id}`, { method: 'DELETE' }, token);
      setConfirmDelete(null);
      setProducts(current => current.filter(item => item.id !== product.id));
      setNotice('Đã ẩn sản phẩm: ' + product.name);
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setBusy(false);
    }
  }

  const groupSpecs = specsByKind[kind] ?? specsByKind['Dầu nhớt'];
  const visibleSpecs = [...commonSpecs, ...groupSpecs];

  const query = search.trim().toLocaleLowerCase('vi');
  const visible = products.filter(product =>
    (!category || String(product.categoryId) === category)
    && [product.name, product.brand, String(product.id)].some(value => value?.toLocaleLowerCase('vi').includes(query)),
  );

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black">Sản phẩm</h1>
      <button type="button" className={primary} onClick={() => openForm()} disabled={showForm || busy || !!confirmDelete || loading || !!loadError}>+ Thêm sản phẩm</button>
    </div>
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
    {confirmDelete && (
      <DeleteConfirmation title="Xác nhận xóa sản phẩm" busy={busy} error={deleteError}
        onCancel={() => setConfirmDelete(null)} onConfirm={() => archive(confirmDelete)}>
        Xóa <strong>“{confirmDelete.name}”</strong> khỏi cửa hàng? Các đơn đã đặt vẫn được giữ nguyên.
      </DeleteConfirmation>
    )}
    {showForm && <dialog
      ref={formDialog}
      aria-labelledby="product-form-title"
      onCancel={event => { event.preventDefault(); if (!busy) setShowForm(false); }}
      onPointerDown={event => { startedOnBackdrop.current = isBackdrop(event); }}
      onClick={event => {
        if (!busy && startedOnBackdrop.current && isBackdrop(event)) setShowForm(false);
        startedOnBackdrop.current = false;
      }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-0 shadow-2xl backdrop:bg-gray-950/50"
    >
    <form onSubmit={submit} className="p-5 sm:p-6" aria-busy={busy}>
      <h2 id="product-form-title" className="mb-4 break-words text-lg font-bold">{editing ? 'Thông tin sản phẩm — ' + editing.name : 'Thêm sản phẩm'}</h2>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm sm:col-span-2">Tên sản phẩm <input name="name" className={input} defaultValue={editing?.name} required minLength={2} maxLength={240} /></label>
        <label className="text-sm">Danh mục <select name="categoryId" className={input} defaultValue={editing?.categoryId ?? ''}>
          <option value="">Chưa phân loại</option>
          {editing?.categoryId && !categories.some(group => String(group.id) === String(editing.categoryId)) && <option value={editing.categoryId}>{editing.categoryName || 'Danh mục hiện tại'} (đã ẩn)</option>}
          {categories.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select></label>
        <label className="text-sm">Nhóm sản phẩm <select name="kind" value={kind} onChange={event => setKind(event.target.value)} className={input}>
          {!Object.hasOwn(specsByKind, kind) && <option>{kind}</option>}
          {Object.keys(specsByKind).map(group => <option key={group}>{group}</option>)}
        </select></label>
        <label className="text-sm">Giá bán (₫) <input name="price" className={input} type="number" min="0.01" max="999999999999.99" step="0.01" defaultValue={editing?.price} required /></label>
        <label className="text-sm">Giá khuyến mãi (₫) <input name="discountPrice" className={input} type="number" min="0.01" max="999999999999.99" step="0.01" defaultValue={editing?.discountPrice ?? ''} /></label>
        <label className="text-sm">{editing ? 'Tồn kho' : 'Tồn kho ban đầu'} <input name="stockQuantity" className={input} type="number" min={0} max={2147483647} step={1} defaultValue={editing?.stockQuantity ?? 0} required /></label>
        <fieldset className="min-w-0 rounded-lg border border-gray-200 p-4 sm:col-span-2">
          <legend className="px-2 text-sm font-semibold">Ảnh sản phẩm</legend>
          <div className="mb-3 flex flex-wrap gap-4 text-sm">
            {[
              ...(editing?.image ? [['keep', 'Giữ ảnh hiện tại'], ['remove', 'Bỏ ảnh']] : []),
              ['url', 'Dán URL'], ['file', 'Tải ảnh từ máy'],
            ].map(([value, label]) => <label key={value} className="flex items-center gap-2">
              <input type="radio" name="imageSource" checked={imageSource === value} onChange={() => { setImageSource(value); setImageError(''); setSaveError(''); }} className="accent-red-600" />
              {label}
            </label>)}
          </div>
          {imageSource === 'url'
            ? <label className="text-sm">URL ảnh <input className={input} type="url" placeholder="https://…" value={imageLink} onChange={event => setImageLink(event.target.value)} /></label>
            : imageSource === 'file' && <label className="text-sm">Chọn ảnh (JPG, PNG, WebP · tối đa 2 MB)
              <input className={input} type="file" accept={imageTypes.join(',')} onChange={chooseFile} />
              {imageFile && <span className="mt-1 block break-all text-xs text-gray-500">Ảnh đã chọn: {imageFile.name}</span>}
            </label>}
          {imageError && <p role="alert" className="mt-2 text-sm text-red-700">{imageError}</p>}
          {preview && <ProductImage key={preview} product={{ image: preview, name: 'Xem trước ảnh sản phẩm' }} className="mt-3 h-28 w-28 rounded-lg border border-gray-100 object-contain" />}
        </fieldset>
        {commonSpecs.map(field => <SpecInput key={field[0]} field={field} value={specValue(editing, field[0])} />)}
        <fieldset key={kind} className="grid min-w-0 gap-4 rounded-lg border border-gray-200 p-4 sm:col-span-2 sm:grid-cols-2">
          <legend className="px-2 text-sm font-semibold">Thông số {kind.toLocaleLowerCase('vi')}</legend>
          {groupSpecs.map(field => <SpecInput key={field[0]} field={field} value={editing?.kind === kind ? specValue(editing, field[0]) : undefined} />)}
        </fieldset>
        <label className="text-sm sm:col-span-2">Mô tả <textarea name="description" rows={3} className={input} defaultValue={editing?.description ?? ''} /></label>
      </fieldset>
      {saveError && <p role="alert" className="mt-3 text-sm text-red-700">{saveError}</p>}
      <div className="mt-4 flex gap-3">
        <button type="submit" disabled={busy} className={primary}>{busy ? 'Đang lưu…' : 'Lưu sản phẩm'}</button>
        <button type="button" disabled={busy} onClick={() => setShowForm(false)} className="px-3 text-sm font-semibold text-gray-600">Đóng</button>
      </div>
    </form>
    </dialog>}
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-wrap gap-3 p-4">
        <input aria-label="Tìm sản phẩm" placeholder="Tìm tên, thương hiệu hoặc mã…" value={search} onChange={event => setSearch(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        <select aria-label="Lọc theo danh mục" value={category} onChange={event => setCategory(event.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="">Tất cả danh mục</option>
          {categories.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select>
      </div>
      {loading ? <p role="status" className="p-4 text-sm text-gray-500">Đang tải sản phẩm…</p> : loadError ?
        <div className="p-4 text-sm"><p role="alert" className="text-red-700">{loadError}</p><button type="button" onClick={() => setRevision(value => value + 1)} className="mt-2 font-bold text-red-700">Thử lại</button></div> :
        visible.length === 0 ? <p className="p-4 text-sm text-gray-500">Không tìm thấy sản phẩm.</p> :
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600"><tr>
                {['Sản phẩm', 'Mã', 'Giá bán', 'Tồn kho', 'Danh mục', 'Thao tác'].map(label => <th key={label} scope="col" className="px-4 py-3">{label}</th>)}
              </tr></thead>
              <tbody>{visible.map(product => <tr key={product.id}
                onClick={() => { if (!showForm && !confirmDelete) openForm(product); }}
                className="cursor-pointer border-t border-gray-100 hover:bg-gray-50 focus-within:bg-gray-50"
              >
                <td className="px-4 py-3">
                  <button type="button" aria-haspopup="dialog" disabled={showForm || !!confirmDelete} onClick={event => { event.stopPropagation(); openForm(product); }} className="flex items-center gap-3 rounded text-left font-semibold">
                    <ProductImage product={product} className="h-10 w-10 shrink-0 object-contain" />
                    <span>{product.name}</span>
                  </button>
                </td>
                <td className="px-4 py-3">{product.id}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatPrice(Number(product.discountPrice ?? product.price))}</td>
                <td className="px-4 py-3">{product.stockQuantity}</td>
                <td className="px-4 py-3">{product.categoryName || '—'}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex gap-3 font-semibold">
                    <button type="button" aria-haspopup="dialog" disabled={showForm || busy} onClick={event => { event.stopPropagation(); setDeleteError(''); setConfirmDelete(product); }} className="text-red-700 hover:underline disabled:opacity-50">Xóa</button>
                  </div>
                </td>
              </tr>)}</tbody>
            </table>
          </div>}
    </div>
  </section>;
}
