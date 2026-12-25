// Guarda la app en el teléfono: abre al instante y también sin internet. Los gastos viajan por otra vía (cola local).
// La versión cambia en 3 lugares a la vez (V, SHELL y el ?v= de compras-model.js en index.html)
// Fase 1 (2026.11.02-diseno.1): se agregan las letras de la app (Manrope y Bricolage Grotesque, OFL) al armazón
// Fase 2 (2026.11.02-diseno.2): Inicio y la hoja de Registrar; mismo armazón, versión nueva
const V = 'jk-compras-20261223-p281';
const SHELL = ['compras-model.js?v=20261223-p281', './', 'index.html', 'manifest.json?v=p281', 'logo.png?v=3', 'icon.png?v=2', 'icon-192.png?v=2', 'icon-192.png?v=3', 'icon-maskable-512.png?v=3', 'icon-512.png?v=3', 'fonts/manrope-latin-wght.woff2', 'fonts/bricolage-latin-wght.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && /^jk-/.test(x)).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // Google Apps Script y demás: directo a internet
  // La prueba de internet nunca consulta ni alimenta Cache Storage.
  if (u.searchParams.has('jk_check') || r.cache === 'no-store') return;
  if (r.mode === 'navigate') { // la app: red primero (siempre la versión nueva); si tarda o no hay internet, la guardada
    e.respondWith((async () => {
      const c = await caches.open(V);
      const copia = async () => (await c.match('index.html')) || (await c.match('./')) || Response.error();
      if (self.navigator?.onLine === false) return copia();
      // IM-10. El plazo incluye el cuerpo completo. No sustituir la copia con una descarga parcial.
      const control = new AbortController();
      let reloj;
      const bajar = async () => {
        const res = await fetch(r, {cache:'no-store', signal:control.signal});
        if (!res.ok) throw Error('Sin página disponible');
        await res.clone().arrayBuffer();
        return res;
      };
      try {
        const limite = new Promise((_, rechazar) => {
          reloj = setTimeout(() => { rechazar(Error('Tiempo agotado')); control.abort(); }, 3500);
        });
        const res = await Promise.race([bajar(), limite]);
        e.waitUntil(c.put('index.html',res.clone()).catch(()=>{}));
        return res;
      } catch (_) { return copia(); }
      finally { clearTimeout(reloj); }
    })());
    return;
  }
  e.respondWith((async () => { // imágenes y demás: lo guardado al instante y se actualiza por detrás
    const c = await caches.open(V), hit = await c.match(r);
    const red = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await red) || Response.error();
  })());
});
