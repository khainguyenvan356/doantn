import { useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { formatPrice } from '../data.js';
import ProductImage from '../ProductImage.jsx';

const normalize = value => value.toLocaleLowerCase('vi')
  .normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
  .replace(/(\d+)\s*w[\s-]*(\d+)/g, '$1w$2').trim();

export function matchesProduct(product, query) {
  const text = normalize([product.name, product.brand, product.grade, product.type, product.kind].filter(Boolean).join(' '));
  return normalize(query).split(/\s+/).every(word => text.includes(word));
}

export default function ProductSearch({ query, products, status, onSearch, onSelect }) {
  const [draft, setDraft] = useState(query);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const listId = useId();
  const keyword = draft.trim();
  const expanded = open && Boolean(keyword);
  const suggestions = expanded && status === 'ready'
    ? products.filter(product => matchesProduct(product, keyword)).slice(0, 6)
    : [];
  const active = activeIndex >= 0 && activeIndex < suggestions.length ? activeIndex : -1;

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function choose(product) {
    close();
    inputRef.current?.blur();
    onSelect(product);
  }

  function handleKey(event) {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      close();
    }
    if (!keyword || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    if (!expanded) {
      setOpen(true);
      return;
    }
    if (!suggestions.length) return;
    const next = event.key === 'ArrowDown'
      ? (active + 1) % suggestions.length
      : (active < 0 ? suggestions.length - 1 : (active - 1 + suggestions.length) % suggestions.length);
    setActiveIndex(next);
    document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' });
  }

  return <form role="search" className="relative mx-auto max-w-xl"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
    onSubmit={event => {
      event.preventDefault();
      if (active >= 0) choose(suggestions[active]);
      else {
        close();
        inputRef.current?.blur();
        onSearch(keyword);
      }
    }}>
    <Search aria-hidden="true" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
    <input ref={inputRef} role="combobox" aria-label="Tìm sản phẩm" aria-autocomplete="list"
      aria-expanded={expanded} aria-controls={expanded ? listId : undefined}
      aria-activedescendant={active >= 0 ? listId + '-' + active : undefined}
      autoComplete="off" value={draft} placeholder="Tìm dầu nhớt, thương hiệu, cấp độ nhớt..."
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={handleKey}
      onChange={event => { setDraft(event.target.value); setActiveIndex(-1); setOpen(true); }}
      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-red-300 focus:bg-white focus:ring-4 focus:ring-red-50 md:py-3" />
    {expanded && <div className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl border border-gray-200 bg-white shadow-xl">
      <ul id={listId} role="listbox" aria-label="Sản phẩm gợi ý" className="max-h-[min(22rem,45dvh)] overflow-y-auto">
        {suggestions.map((product, index) => <li key={product.id} id={listId + '-' + index} role="option" aria-selected={active === index}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(product)}
          className={'flex cursor-pointer items-center gap-3 border-b border-gray-100 px-3 py-2 last:border-0 hover:bg-red-50 ' + (active === index ? 'bg-red-50' : '')}>
          <ProductImage product={product} className="h-10 w-10 shrink-0 rounded-lg bg-gray-50 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900">{product.name}</p>
            <p className="truncate text-xs text-gray-500">{[product.brand, product.grade].filter(Boolean).join(' · ')}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-red-700">{formatPrice(product.price)}</span>
        </li>)}
      </ul>
      {!suggestions.length && <p role="status" className="px-4 py-3 text-sm text-gray-600">
        {status === 'loading' ? 'Đang tải sản phẩm…' : status === 'error' ? 'Không thể tải gợi ý sản phẩm.' : 'Không tìm thấy sản phẩm phù hợp.'}
      </p>}
    </div>}
  </form>;
}
