// Service worker de NIDO · Personal Finance (antes "Presupuesto Familiar").
// Estrategia "primero la red": si hay internet se baja siempre la última versión de la app
// (así los cambios que publiques llegan solos); sin internet, o si el sitio responde con error, se usa la copia guardada.
// Los datos del usuario NO pasan por aquí: viven en localStorage y no se tocan al actualizar.
const CACHE = 'presupuesto-v5'; // v5: si el sitio responde con error, abre la copia guardada
const ARCHIVOS = ['./', './presupuesto.html', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const guardada = () => caches.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === 'navigate' ? caches.match('./presupuesto.html') : undefined));
  e.respondWith(
    // 'no-cache' obliga a preguntar al servidor si hay versión nueva (evita quedarse con una copia vieja)
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
        // 404 o error del servidor (p. ej. GitHub Pages sin desplegar): mejor la copia guardada, si existe
        return res.status >= 400 ? guardada().then(r => r || res) : res;
      })
      .catch(guardada)
  );
});
