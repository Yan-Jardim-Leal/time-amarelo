import { useSyncExternalStore } from 'react';

/* Estado da interface (o mesmo objeto S do protótipo). As ações alteram-no e chamam render(). */
export const S = {
  G: [{ id: 'D-2026-04', k: 'dossie', per: 300, base: -30, ti: 'Dossiê para fiscalização', signed: 'digital' }, { id: 'D-2025-12', k: 'anual', per: 365, base: -345, ti: 'Relatório anual 2025', signed: 'papel' }],
  ed: { sel: null, t: 'EXT' },
  archive: [{ n: 'inspecao_2023.pdf', d: -400 }, { n: 'folha_servico_2024.jpg', d: -300 }],
  arch: null, floor: 0, rtab: 'Todos', f: null,
  ch: { push: true, mail: true, sms: false, inapp: true },
  simDone: false, reg: {}, marks: [], mt: 'EXT', up: null,
  theme: '', anim: false,
};

/* Pequena loja externa: cada chamada a render() volta a desenhar os componentes que a usam. */
function createStore() {
  let v = 0; const subs = new Set();
  return {
    bump: () => { v++; subs.forEach(f => f()) },
    sub: f => { subs.add(f); return () => subs.delete(f) },
    get: () => v,
  };
}
const main = createStore();
export const render = main.bump;
export const useRender = () => useSyncExternalStore(main.sub, main.get);

/* Navegação por hash, como no protótipo */
export const go = h => { location.hash = h };

/* Toast */
const toastStore = createStore();
export const toastState = { text: '', on: false };
let tt;
export const toast = t => { toastState.text = t; toastState.on = true; toastStore.bump(); clearTimeout(tt); tt = setTimeout(() => { toastState.on = false; toastStore.bump() }, 3000) };
export const useToast = () => useSyncExternalStore(toastStore.sub, toastStore.get);

/* Folha (export, import, resultados) */
const sheetStore = createStore();
export const sheetState = { node: null, on: false, id: 0 };
let sheetT;
export function openSheet(node) { clearTimeout(sheetT); sheetState.node = node; sheetState.on = false; sheetState.id++; sheetStore.bump() }
export function closeSheet(now) {
  if (!sheetState.node) return;
  clearTimeout(sheetT);
  if (now) { sheetState.node = null; sheetState.on = false; sheetStore.bump(); return }
  sheetState.on = false; sheetStore.bump();
  sheetT = setTimeout(() => { sheetState.node = null; sheetStore.bump() }, 420);
}
export const showSheet = () => { sheetState.on = true; sheetStore.bump() };
export const useSheet = () => useSyncExternalStore(sheetStore.sub, sheetStore.get);

/* Pop-up de alertas dentro da app: um de cada vez */
const popStore = createStore();
export const popState = { cur: null, on: false, queue: [], id: 0 };
let pT;
export const usePop = () => useSyncExternalStore(popStore.sub, popStore.get);
export function popAlert(title, body, url) { popState.queue.push({ title, body, url }); if (!popState.cur) nextPop() }
function nextPop() {
  const a = popState.queue.shift();
  if (!a) { popState.cur = null; popState.on = false; popStore.bump(); return }
  popState.cur = a; popState.on = false; popState.id++; popStore.bump();
  try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(40) } catch { /* sem vibração */ }
  clearTimeout(pT); pT = setTimeout(() => closePop(), 6000);
}
export const showPop = () => { popState.on = true; popStore.bump() };
export function closePop(goTo) {
  clearTimeout(pT);
  const a = popState.cur;
  if (goTo && a && a.url) location.hash = a.url.slice(1);
  popState.on = false; popStore.bump();
  setTimeout(nextPop, 450);
}
export const pausePop = () => clearTimeout(pT);
export const resumePop = () => { if (popState.cur) { clearTimeout(pT); pT = setTimeout(() => closePop(), 2500) } };
