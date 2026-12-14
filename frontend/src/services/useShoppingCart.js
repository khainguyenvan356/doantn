import { useEffect, useRef, useState } from 'react';
import { apiRequest } from './api.js';

const guestKey = 'lubeCenterGuestCart';
const defaultColor = 'from-gray-50 to-gray-100';

function readGuestCart() {
  try {
    const items = JSON.parse(localStorage.getItem(guestKey));
    return Array.isArray(items) ? items.filter(item =>
      Number.isSafeInteger(item?.id) && item.id > 0 && Number.isSafeInteger(item.qty) && item.qty > 0,
    ) : [];
  } catch {
    return [];
  }
}

export function useShoppingCart({ token, checkingSession, catalogProducts, catalogReady, getToken }) {
  const [guest, setGuest] = useState(readGuestCart);
  const [remote, setRemote] = useState(null);
  const [retry, setRetry] = useState(0);
  const request = useRef(null);
  const account = token === remote?.token ? remote : null;
  const loading = checkingSession || Boolean(token && !account);
  const busy = account?.busy ?? false;

  function saveGuest(items) {
    setGuest(items);
    try {
      if (items.length) localStorage.setItem(guestKey, JSON.stringify(items));
      else localStorage.removeItem(guestKey);
    } catch {
      // Keep the current tab usable if browser storage is unavailable.
    }
  }

  useEffect(() => {
    if (!token) {
      setRemote(null);
      return;
    }
    let active = true;
    const items = guest.map(item => ({ productId: item.id, quantity: item.qty }));
    const options = items.length ? { method: 'POST', body: { items } } : {};
    apiRequest(items.length ? '/cart/merge' : '/cart', options, token)
      .then(rows => {
        if (!active || getToken() !== token) return;
        const lines = rows.map(({ productId, quantity, discountPrice, ...product }) => ({
          ...product, id: Number(productId), qty: quantity,
          price: Number(discountPrice ?? product.price), color: defaultColor,
        }));
        const adjusted = items.some(item => !lines.some(line => line.id === item.productId && line.qty >= item.quantity));
        setRemote({ token, lines, error: '', notice: adjusted ? 'Một số sản phẩm trong giỏ khách đã hết hàng hoặc được giảm số lượng theo tồn kho.' : '' });
        if (items.length) saveGuest([]);
      })
      .catch(() => {
        if (active && getToken() === token) setRemote({ token, lines: [], loadFailed: true, error: 'Không thể tải giỏ hàng. Vui lòng thử lại.' });
      });
    return () => { active = false; };
    // Guest items are snapshotted once for each sign-in or explicit retry.
  }, [token, retry, getToken]);

  const catalog = new Map(catalogProducts.map(product => [product.id, product]));
  const cart = (token ? account?.lines ?? [] : guest).flatMap(item => {
    const product = catalogReady ? catalog.get(item.id) : undefined;
    if (!product && catalogReady && !token) return [];
    return [{ ...item, ...product, qty: item.qty }];
  });
  const unavailable = loading || busy || Boolean(account?.loadFailed);

  async function mutate(method, product, quantity) {
    if (unavailable || (token && request.current === token)) {
      throw new Error(account?.error || 'Giỏ hàng đang đồng bộ. Vui lòng thử lại.');
    }
    const id = Number(product.id);
    const applyChange = (lines, qty) => {
      if (method === 'DELETE') return lines.filter(line => line.id !== id);
      if (lines.some(line => line.id === id)) return lines.map(line => line.id === id ? { ...line, qty } : line);
      return [...lines, { ...product, id, color: product.color || defaultColor, qty }];
    };
    if (!token) {
      const qty = method === 'POST' ? (guest.find(line => line.id === id)?.qty ?? 0) + quantity : quantity;
      if (method !== 'DELETE' && product.stockQuantity != null && qty > product.stockQuantity) {
        throw new Error('Số lượng vượt quá tồn kho.');
      }
      saveGuest(applyChange(guest, qty));
      return;
    }
    request.current = token;
    setRemote(current => ({ ...current, busy: true, error: '' }));
    try {
      const path = method === 'POST' ? '/cart/items' : `/cart/items/${id}`;
      const body = method === 'POST' ? { productId: id, quantity } : method === 'PATCH' ? { quantity } : undefined;
      const result = await apiRequest(path, { method, body }, token);
      if (getToken() === token) setRemote(current => current?.token === token
        ? { ...current, lines: applyChange(current.lines, result.quantity) } : current);
    } catch (error) {
      if (getToken() === token) setRemote(current => current?.token === token
        ? { ...current, error: error.message } : current);
      throw error;
    } finally {
      if (request.current === token) request.current = null;
      setRemote(current => current?.token === token ? { ...current, busy: false } : current);
    }
  }

  return {
    cart, loading, unavailable, loadFailed: account?.loadFailed,
    error: account?.error, notice: account?.notice, mutate,
    reload: () => { setRemote(null); setRetry(value => value + 1); },
    clearAfterOrder: () => setRemote(current => current?.token === token ? { ...current, lines: [], notice: '' } : current),
  };
}
