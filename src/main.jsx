import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const start = (initial = {}) =>
  createRoot(document.getElementById('root')).render(
    <StrictMode><App initial={initial || {}} /></StrictMode>
  );

const hot = window.claude?.hot;
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

// PWA: funciona sin conexión cuando se sirve desde un dominio propio (https).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    try { navigator.serviceWorker?.register('./sw.js').catch(() => {}); } catch { /* entorno sin service worker */ }
  });
}
