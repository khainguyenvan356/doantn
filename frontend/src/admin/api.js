const API_BASE = import.meta.env.VITE_API_URL || '/api';
export const ADMIN_TOKEN_KEY = 'lubeCenterAdminToken';

export async function downloadOrdersCsv(query, token) {
  const response = await fetch(`${API_BASE}/admin/reports/orders.csv?${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok || !response.headers.get('Content-Type')?.includes('text/csv')) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || 'Không thể tải tệp CSV.');
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lube-center-orders.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function apiRequest(path, options = {}, token = sessionStorage.getItem(ADMIN_TOKEN_KEY)) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
  return data;
}
