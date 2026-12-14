import { useEffect, useId, useState } from 'react';

const brandColors = {
  Motul: '#dc2626',
  Castrol: '#15803d',
  Shell: '#eab308',
  'Liqui Moly': '#1f2937',
  Mobil: '#1d4ed8',
  TotalEnergies: '#ea580c',
  Bosch: '#b91c1c',
};

export default function ProductImage({ product, className = '' }) {
  const [failed, setFailed] = useState(false);
  const gradientId = useId();
  useEffect(() => setFailed(false), [product.image]);

  if (product.image && !failed) {
    return <img src={product.image} alt={product.name} loading="lazy" onError={() => setFailed(true)} className={className} />;
  }

  const color = brandColors[product.brand] || '#dc2626';
  return <div role="img" aria-label={product.name} className={`${className} grid place-items-center overflow-hidden rounded-xl bg-white/70 p-2`}>
    <svg viewBox="0 0 180 190" className="h-full w-full" aria-hidden="true">
      <defs><linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1"><stop stopColor={color}/><stop offset="1" stopColor="#111827"/></linearGradient></defs>
      <ellipse cx="90" cy="174" rx="52" ry="8" fill="#111827" opacity=".1"/>
      <rect x="72" y="12" width="36" height="24" rx="4" fill="#111827"/>
      <path d="M68 34h44l7 18v13l18 14v77a11 11 0 0 1-11 11H54a11 11 0 0 1-11-11V79l18-14V52z" fill={`url(#${gradientId})`}/>
      <path d="M51 91h78v47H51z" fill="#fff"/><rect x="51" y="91" width="78" height="10" fill={color}/>
      <text x="90" y="117" textAnchor="middle" fontSize="9" fontWeight="700" fill="#111827">{(product.brand || 'LUBE').slice(0, 14)}</text>
      <text x="90" y="130" textAnchor="middle" fontSize="6" fill="#4b5563">{(product.grade || product.kind || 'SẢN PHẨM').slice(0, 20)}</text>
      <text x="90" y="164" textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff">LUBE CENTER</text>
    </svg>
  </div>;
}
