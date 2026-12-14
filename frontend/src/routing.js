import { useSyncExternalStore } from 'react';

export const shopPaths = {
  home: '/',
  catalog: '/products',
  cart: '/cart',
  dashboard: '/account/orders',
  profile: '/account/profile',
  login: '/login',
  register: '/register',
  'checkout-login': '/checkout/login',
  'checkout-register': '/checkout/register',
  about: '/about',
  news: '/news',
};

export const adminPaths = {
  overview: '/admin',
  orders: '/admin/orders',
  products: '/admin/products',
  categories: '/admin/categories',
  customers: '/admin/customers',
  reports: '/admin/reports',
  settings: '/admin/settings',
};

const routeEvent = 'lube-center:navigate';
const getLocation = () => window.location.pathname + window.location.search;

function subscribe(listener) {
  window.addEventListener('popstate', listener);
  window.addEventListener(routeEvent, listener);
  return () => {
    window.removeEventListener('popstate', listener);
    window.removeEventListener(routeEvent, listener);
  };
}

export function useRoute() {
  const location = useSyncExternalStore(subscribe, getLocation);
  const { pathname, search } = new URL(location, window.location.origin);
  return { path: pathname.replace(/\/+$/, '') || '/', params: new URLSearchParams(search) };
}

export function navigate(to, { replace = false, scroll = true } = {}) {
  if (getLocation() === to) return;
  if (replace) window.history.replaceState(null, '', to);
  else window.history.pushState(null, '', to);
  window.dispatchEvent(new Event(routeEvent));
  if (scroll) window.scrollTo(0, 0);
}

