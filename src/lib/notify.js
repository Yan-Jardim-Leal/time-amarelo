/* Notificações do sistema, alertas diários, pop-ups e instalação da PWA */
import { EQ, TY, loc, rel, day } from '../data.js';
import { S, render, popAlert } from '../store.js';

export const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
export const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export const install = { evt: null };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); install.evt = e; if (location.hash === '#conta') render() });

let SWR = null;
export function registerSW() {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').then(r => { SWR = r }).catch(() => { });
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'alert' && S.ch.inapp) popAlert(d.title || 'Registos', d.body || '', d.url || '#alertas') });
}

export async function notify(title, body, url) {
  try {
    if (!('Notification' in window)) { popAlert(title, body, url); return false }
    let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') { popAlert(title, body, url); render(); return false }
    const reg = SWR || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration());
    const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: url || title, data: { url: url || '#inicio' }, vibrate: [80, 40, 80] };
    if (reg) await reg.showNotification(title, opt); else new Notification(title, opt);
    return true;
  } catch { popAlert(title, body, url); return false }
}

/* Prazos a 60, 30, 15, 7 e 0 dias, vencidos e uma anomalia em aberto */
export function dueAlerts() {
  const due = [...EQ].filter(e => e.next < 0 || [60, 30, 15, 7, 0].some(n => e.next <= n && e.next > n - (n ? 8 : 1))).sort((a, b) => a.next - b.next).slice(0, 2);
  const L = due.map(e => [e.next < 0 ? 'Manutenção vencida' : 'Manutenção a chegar', `${e.id} · ${TY[e.t].n}, ${loc(e)}: ${e.next < 0 ? 'vencida ' + rel(e.next) : 'prazo ' + rel(e.next)}.`, '#eq-' + e.id.toLowerCase()]);
  const a = EQ.find(e => e.anom); if (a) L.push(['Anomalia por resolver', `${a.id}: ${a.anom}. Toque para ver a pendência.`, '#pendencias']);
  return L;
}
export function dailyAlerts() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const t = day(0).toDateString(); try { if (localStorage.getItem('mdl-last-alert') === t) return; localStorage.setItem('mdl-last-alert', t) } catch { /* sem armazenamento */ }
  dueAlerts().forEach((a, i) => setTimeout(() => { if (document.hidden) notify(...a) }, i * 1500));
}
export function inAppAlerts() {
  if (!S.ch.inapp) return;
  try { if (sessionStorage.getItem('mdl-pop')) return; sessionStorage.setItem('mdl-pop', '1') } catch { /* sem armazenamento */ }
  dueAlerts().forEach(a => popAlert(...a));
}
