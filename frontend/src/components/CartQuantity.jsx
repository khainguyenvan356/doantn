import { Minus, Plus } from 'lucide-react';

const buttonClass = 'grid h-9 w-9 shrink-0 place-items-center text-gray-700 hover:bg-red-50 hover:text-red-700 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent';

export default function CartQuantity({ item, disabled, onChange }) {
  const atStockLimit = item.stockQuantity != null && item.qty >= item.stockQuantity;
  return (
    <div role="group" aria-label={`Số lượng ${item.name}`} className="inline-flex items-center rounded-lg border border-gray-200">
      <button type="button" aria-label="Giảm số lượng" disabled={disabled || item.qty <= 1}
        onClick={() => onChange('PATCH', item, item.qty - 1)} className={buttonClass}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <span aria-live="polite" className="min-w-8 text-center text-sm font-bold tabular-nums">{item.qty}</span>
      <button type="button" aria-label="Tăng số lượng" disabled={disabled || atStockLimit}
        title={atStockLimit ? 'Đã đạt số lượng tồn kho' : undefined}
        onClick={() => onChange('PATCH', item, item.qty + 1)} className={buttonClass}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
