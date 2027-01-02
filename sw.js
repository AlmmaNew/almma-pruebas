// ALMMA · service worker de la pantalla "Mi día" (mi-dia.html)
// Guarda en el móvil la propia aplicación (pantalla, iconos y la librería) para que se abra
// aunque no haya cobertura. Los DATOS (montajes del día) y las fotos/firmas pendientes los
// guarda la propia pantalla en el móvil; esto solo cubre el "programa".
// Estrategia: primero intenta la red (para recibir mejoras) pero con un límite de 4 segundos;
// si no hay cobertura o va muy lenta, usa lo guardado.
// 21-12-2026 (con mala cobertura la pantalla se quedaba en blanco): Mi día se abre SIEMPRE con lo guardado, al momento, y lo nuevo se baja
// por detrás para la próxima vez (refrescar). El límite de 4 s cuenta hasta tener el fichero ENTERO: antes bastaba con que empezara a llegar
// y, si la señal se cortaba a medias, no acababa nunca. Las demás pantallas tienen 12 s para empezar a llegar; si no, SIN_RED.
// 20-12-2026: el icono de ALMMA abre login.html, que no está guardada → sin cobertura se responde con SIN_RED, que lleva a Mi día
// si en este móvil se usa. La librería se guarda al instalar (antes nunca: al venir de otra web llega «opaca» y no se guardaba).
const V = "almma-mi-dia-v25";
// 30-12-2026: los .js y .css que llevan ?v= se sirven de lo guardado, sin preguntar (al cambiar el fichero se sube el número en las pantallas); por si a alguien
// se le olvida subirlo, se repasan por detrás cada 10 minutos. Y las pantallas se piden mientras este programa arranca (navigationPreload).
const VERSIONES = "almma-versiones";
async function conVersion(e, req) {
  const c = await caches.open(VERSIONES), g = await c.match(req.url);
  const bajar = async opc => {
    const r = await fetch(req.url, opc); if (!r.ok) return r;
    const b = await r.blob(), h = { "Content-Type": r.headers.get("Content-Type") || "", "x-almma-t": String(Date.now()) }, ruta = new URL(req.url).pathname;
    for (const k of await c.keys()) if (new URL(k.url).pathname === ruta && k.url !== req.url) await c.delete(k);
    await c.put(req.url, new Response(b, { headers: h }));
    return new Response(b, { headers: h });
  };
  if (!g) return bajar();
  if (Date.now() - Number(g.headers.get("x-almma-t")) > 600000) e.waitUntil(bajar({ cache: "no-cache" }).catch(() => {}));
  return g;
}
const PROPIOS = ["mi-dia.html", "subir_archivos.js", "reducir_video.js", "mediabunny.min.js", "instrucciones_orden.js", "calendario.js", "sesion.js", "volver.js", "fondo_tienda.js?v=8", "juego_cuenta.js?v=1", "juego.js?v=5", "marca.css?v=5", "logo_barra.svg?v=2", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
const RUTAS = PROPIOS.map(p => "/" + p.split("?")[0]);
// la MISMA dirección que en mi-dia.html: si se cambia allí, cambiarla aquí
const LIBRERIA = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
const BUSCAR = { ignoreSearch: true, ignoreVary: true };
const SIN_RED = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALMMA · Sin cobertura</title>' +
  '<script>try{if(localStorage.getItem("almma_usa_midia")&&/(^\\/$|\\/(index|login|inicio)\\.html$)/.test(location.pathname))location.replace("mi-dia.html")}catch(e){}</script>' +
  '<style>body{font:18px/1.5 system-ui,sans-serif;margin:0;padding:15vh 24px;text-align:center;color:#3d2430;background:#f6f1e7}a,button{display:block;width:100%;max-width:340px;box-sizing:border-box;margin:14px auto 0;padding:14px;border:0;border-radius:10px;background:#104f80;color:#fff;font:700 17px system-ui,sans-serif;text-decoration:none}a{background:#54454d}</style></head>' +
  '<body><h1>📵 Sin cobertura</h1><p>Esta pantalla necesita conexión.<br>Los montadores pueden seguir trabajando en <b>Mi día</b>.</p><button onclick="location.reload()">Volver a intentarlo</button><a href="mi-dia.html">📱 Abrir Mi día</a></body></html>';

const sinRed = () => new Response(SIN_RED, { headers: { "Content-Type": "text/html; charset=utf-8" } });
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(PROPIOS.map(p => new Request(p, { cache: "reload" })).concat(new Request(LIBRERIA, { mode: "cors" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== VERSIONES).map(k => caches.delete(k)))).then(() => self.registration.navigationPreload && self.registration.navigationPreload.enable()).then(() => self.clients.claim()));
});
const limite = (p, ms) => new Promise((ok, ko) => {
  const t = setTimeout(() => ko(new Error("lento")), ms);
  p.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); ko(e); });
});
// el fichero entero, no solo el principio
const entero = req => fetch(req).then(async r => { if (!r.ok) return r; const b = await r.blob(); return new Response(b, { status: 200, headers: r.headers }); });
const guardado = async req => { const c = await caches.open(V); return (await c.match(req)) || c.match(req, BUSCAR); };
let refrescado = 0;
// Baja todo lo de Mi día y lo cambia de una vez, solo si ha llegado completo (nunca media versión nueva y media vieja)
async function refrescar() {
  if (Date.now() - refrescado < 60000) return;
  refrescado = Date.now();
  const nuevos = await Promise.all(PROPIOS.map(async p => { const r = await entero(new Request(p, { cache: "no-cache" })); if (!r.ok) throw new Error(p); return [p, r]; }));
  const c = await caches.open(V);
  await Promise.all(nuevos.map(([p, r]) => c.put(p, r)));
}
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (req.url === LIBRERIA) {                 // versión fija: no cambia nunca, la guardada vale siempre
    e.respondWith(caches.match(req, BUSCAR).then(r => r || fetch(req)));
    return;
  }
  if (url.origin !== location.origin) return; // Supabase y lo demás, directo a la red
  const deMiDia = req.mode === "navigate" ? url.pathname.endsWith("/mi-dia.html") : /\/mi-dia\.html/.test(req.referrer);
  if (deMiDia && RUTAS.some(p => url.pathname.endsWith(p))) {
    e.respondWith(guardado(req).then(r => r || limite(entero(req), 12000)).catch(() => req.mode === "navigate" ? sinRed() : Response.error()));
    if (req.mode === "navigate") e.waitUntil(Promise.all([refrescar().catch(() => {}), Promise.resolve(e.preloadResponse).catch(() => {})]));
  } else if (url.searchParams.has("v") && /\.(js|css)$/.test(url.pathname) && !/\/mi-dia\.html/.test(req.referrer)) {
    e.respondWith(conVersion(e, req).catch(() => fetch(req)));
  } else if (RUTAS.some(p => url.pathname.endsWith(p))) {
    e.respondWith(
      limite(entero(req), 4000).then(r => {
        if (r && r.ok) { const copia = r.clone(); caches.open(V).then(c => c.put(req, copia)); }
        return r;
      }).catch(() => guardado(req).then(r => r || fetch(req)))
    );
  } else if (req.mode === "navigate") {       // cualquier otra pantalla: de la red y, si no hay, el aviso
    e.respondWith(limite(Promise.resolve(e.preloadResponse).catch(() => null).then(r => r || fetch(req)), 12000).catch(sinRed));
  }
});
