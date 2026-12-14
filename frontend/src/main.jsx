import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import AdminApp from './admin/AdminApp.jsx';
import { useRoute } from './routing.js';
import './index.css';

function RootApp() {
  const route = useRoute();
  return route.path === '/admin' || route.path.startsWith('/admin/')
    ? <AdminApp route={route} />
    : <App route={route} />;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><RootApp /></React.StrictMode>);
