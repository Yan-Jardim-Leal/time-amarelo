/* Service worker: instala a app, funciona sem rede e mostra notificações. */
// No build (npm run build), o Vite substitui estes dois valores: a versão muda sozinha a cada build
// e a lista inclui todos os ficheiros gerados (JS, CSS, bibliotecas de Excel e PDF), para funcionar sem rede.
const CACHE = 'registos-' + self.__BUILD_ID__;
const ASSETS = self.__ASSETS__;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    // Página: tenta a rede, sem rede usa a cópia guardada.
    e.respondWith(fetch(req).then(r => { caches.open(CACHE).then(c => c.put('./index.html', r.clone())); return r; }).catch(() => caches.match('./index.html', { ignoreVary: true })));
    return;
  }
  // Resto (ícones, letras, bibliotecas): usa a cópia e atualiza em segundo plano.
  // ignoreVary: os módulos JS e o CSS do Vite são pedidos com cabeçalho Origin, que não existia ao guardar
  e.respondWith(caches.match(req, { ignoreVary: true }).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') caches.open(CACHE).then(c => c.put(req, r.clone())); return r; }).catch(() => hit);
    return hit || net;
  }));
});

// Notificações enviadas por um servidor (Web Push), para quando a app está fechada.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  // Se a app estiver aberta, mostra também o alerta em pop-up dentro da app.
  self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage({ type: 'alert', title: d.title, body: d.body, url: d.url })));
  e.waitUntil(self.registration.showNotification(d.title || 'Registos', {
    body: d.body || 'Tem um alerta de segurança.',
    icon: 'icons/icon-192.png', badge: 'icons/badge-96.png',
    tag: d.tag || d.url || 'registos', data: { url: d.url || '#alertas' }, vibrate: [80, 40, 80]
  }));
});

// Tocar na notificação abre a app no ecrã certo.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL('./' + ((e.notification.data && e.notification.data.url) || '#inicio'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate ? c.navigate(target) : null; return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
