// ALMMA · service worker de la pantalla "Mi día" (mi-dia.html)
// Guarda en el móvil la propia aplicación (pantalla, iconos y la librería) para que se abra
// aunque no haya cobertura. Los DATOS (montajes del día) y las fotos/firmas pendientes los
// guarda la propia pantalla en el móvil; esto solo cubre el "programa".
// Estrategia: primero intenta la red (para recibir mejoras) pero con un límite de 4 segundos;
// si no hay cobertura o va muy lenta, usa lo guardado.
// 20-12-2026: el icono de ALMMA abre login.html, que no está guardada → sin cobertura se responde con SIN_RED, que lleva a Mi día
// si en este móvil se usa. La librería se guarda al instalar (antes nunca: al venir de otra web llega «opaca» y no se guardaba).
const V = "almma-mi-dia-v13";
const PROPIOS = ["mi-dia.html", "subir_archivos.js", "reducir_video.js", "mediabunny.min.js", "instrucciones_orden.js", "calendario.js", "sesion.js", "volver.js", "fondo_tienda.js?v=6", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
const RUTAS = PROPIOS.map(p => "/" + p.split("?")[0]);
// la MISMA dirección que en mi-dia.html: si se cambia allí, cambiarla aquí
const LIBRERIA = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
const BUSCAR = { ignoreSearch: true, ignoreVary: true };
const SIN_RED = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALMMA · Sin cobertura</title>' +
  '<script>try{if(localStorage.getItem("almma_usa_midia")&&/(^\\/$|\\/(index|login|inicio)\\.html$)/.test(location.pathname))location.replace("mi-dia.html")}catch(e){}</script>' +
  '<style>body{font:18px/1.5 system-ui,sans-serif;margin:0;padding:15vh 24px;text-align:center;color:#1e293b;background:#f1f5f9}a,button{display:block;width:100%;max-width:340px;box-sizing:border-box;margin:14px auto 0;padding:14px;border:0;border-radius:10px;background:#1e40af;color:#fff;font:700 17px system-ui,sans-serif;text-decoration:none}a{background:#475569}</style></head>' +
  '<body><h1>📵 Sin cobertura</h1><p>Esta pantalla necesita conexión.<br>Los montadores pueden seguir trabajando en <b>Mi día</b>.</p><button onclick="location.reload()">Volver a intentarlo</button><a href="mi-dia.html">📱 Abrir Mi día</a></body></html>';

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(PROPIOS.map(p => new Request(p, { cache: "reload" })).concat(new Request(LIBRERIA, { mode: "cors" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function conLimite(req, ms) {
  return new Promise((ok, ko) => {
    const t = setTimeout(() => ko(new Error("lento")), ms);
    fetch(req).then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); ko(e); });
  });
}
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (req.url === LIBRERIA) {                 // versión fija: no cambia nunca, la guardada vale siempre
    e.respondWith(caches.match(req, BUSCAR).then(r => r || fetch(req)));
    return;
  }
  if (url.origin !== location.origin) return; // Supabase y lo demás, directo a la red
  if (RUTAS.some(p => url.pathname.endsWith(p))) {
    e.respondWith(
      conLimite(req, 4000).then(r => {
        if (r && r.ok) { const copia = r.clone(); caches.open(V).then(c => c.put(req, copia)); }
        return r;
      }).catch(() => caches.match(req, BUSCAR).then(r => r || Response.error()))
    );
  } else if (req.mode === "navigate") {       // cualquier otra pantalla: de la red y, si no hay, el aviso
    e.respondWith(fetch(req).catch(() => new Response(SIN_RED, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
  }
});
