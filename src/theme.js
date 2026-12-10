/* Modo claro, escuro ou automático (guardado no navegador) */
import { S } from './store.js';

export function applyTheme() {
  const r = document.documentElement;
  if (S.theme) r.dataset.theme = S.theme; else r.removeAttribute('data-theme');
  try { localStorage.setItem('mdl-theme', S.theme || '') } catch { /* sem armazenamento */ }
}
export function loadTheme() {
  try { S.theme = localStorage.getItem('mdl-theme') || '' } catch { S.theme = '' }
  if (S.theme) applyTheme();
}
