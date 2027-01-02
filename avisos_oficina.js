// ALMMA · avisos_oficina.js (20-12-2026, petición de Arturo: «todos en la campana y diseminados por ahí no son legibles»)
// BANDEJA DE AVISOS de la oficina y de las TIENDAS (cada una con sus tipos), separada por tipos. Cada tipo tiene su botón con su color y su número, y su propia lista.
//  - En Inicio y en Órdenes (páginas con <div id="avisos_oficina">) sale la fila de botones a la vista.
//  - En las demás pantallas de la oficina, un botón 🔔 en la barra de arriba abre la misma bandeja.
// Sustituye en la oficina a la campana redonda y a los cuatro recuadros sueltos de pedidos.html. En las tiendas sustituye a campana.js.
// Sin SQL: lee avisos, avisos_cambios_tienda, mensajes_orden, entregas_24_48, reservas_fecha_oficina(), servicios_orden y citas_montaje.
// Si una de esas consultas falla, su tipo sale con «⚠» y lo dice en la lista (no se enseña un 0 falso).
// Otras pantallas pueden llamar a refrescarAvisos() después de guardar algo.
(function () {
  /* ---------- globos: al pasar el ratón (o llegar con el teclado) por algo con data-globo="Título\nexplicación" ---------- */
  let globo = null, deQuien = null;
  const quitarGlobo = () => { if (globo) globo.remove(); globo = deQuien = null; };
  function ponerGlobo(el) {
    if (el === deQuien) return;
    quitarGlobo(); deQuien = el;
    const [t, ...r] = (el.dataset.globo || "").split("\n"); if (!t) return;
    globo = document.createElement("div"); globo.id = "av_globo"; globo.setAttribute("role", "tooltip");
    globo.style.cssText = "position:fixed;z-index:2147483300;max-width:min(300px,calc(100vw - 16px));background:#231219;color:#f6f1e7;border-radius:10px;padding:9px 12px;font:13px/1.45 -apple-system,'Segoe UI',Arial,sans-serif;text-align:left;white-space:pre-line;box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none;left:0;top:0";
    const b = document.createElement("b"); b.textContent = t; b.style.cssText = "display:block;font-size:14px;color:#fff"; globo.appendChild(b);
    if (r.length) globo.appendChild(document.createTextNode(r.join("\n")));
    document.body.appendChild(globo);
    const c = el.getBoundingClientRect(), g = globo.getBoundingClientRect();
    globo.style.left = Math.max(8, Math.min(c.left + c.width / 2 - g.width / 2, innerWidth - g.width - 8)) + "px";
    globo.style.top = (c.bottom + 8 + g.height > innerHeight ? Math.max(8, c.top - g.height - 8) : c.bottom + 8) + "px";
  }
  const alEntrar = e => { const el = e.target.closest && e.target.closest("[data-globo]"); if (el) ponerGlobo(el); else quitarGlobo(); };
  if (matchMedia("(hover: hover)").matches) document.addEventListener("mouseover", alEntrar);   // en el móvil no hay ratón: estorbaría al tocar
  document.addEventListener("focusin", e => { if (e.target.matches && e.target.matches("[data-globo]:focus-visible")) ponerGlobo(e.target); });
  ["focusout", "mousedown", "scroll"].forEach(x => document.addEventListener(x, quitarGlobo, true));
  document.documentElement.addEventListener("mouseleave", quitarGlobo);

  /* ---------- FORMATO CLARO de avisos y mensajes (20-12-2026): título en mayúsculas con su color, «ANTES / AHORA» en dos recuadros,
     cada dato con su etiqueta y lo que alguien ha escrito aparte. Lo usan la bandeja, la ficha de la orden (pedidos.html) y la pantalla del pedido
     de la tienda. Solo cambia cómo se ve: los textos guardados no se tocan. ---------- */
  const TONO = { rojo: "#b91c1c", naranja: "#c2410c", verde: "#15803d", azul: "#104f80", morado: "#6d28d9", gris: "#54454d" };
  const TILDE = { "°": "á", "©": "é", "≠": "í", "≥": "ó", "∫": "ú", "±": "ñ" };   // avisos automáticos guardados con las tildes estropeadas («mercanc√≠a»)
  const arregla = s => String(s || "").replace(/√([°©≠≥∫±])/g, (x, c) => TILDE[c]);
  const eh = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // importes, fechas y plazos, en negrita
  const marca = s => eh(s).replace(/(\d[\d.]*,\d\d €|\b\d{1,2}\/\d{1,2}(?:\/\d{4})?(?: \d{1,2}:\d{2})?\b|\b\d{2} h\b(?! laborables))/gi, "<b>$1</b>");
  const campo = (k, v) => '<div class="avz-l"><span>' + eh(k) + "</span><div>" + v + "</div></div>";
  const sinC = s => String(s).trim().replace(/^«([\s\S]*)»$/, "$1");
  const cita = s => '<div class="avz-q">' + eh(sinC(s)) + "</div>";
  const antesAhora = (a, b, k) => '<div class="avz-ba">' + (k ? "<h6>" + eh(k) + "</h6>" : "") + '<div class="a"><span>Antes</span>' + eh(sinC(a)) + '</div><div class="b"><span>Ahora</span>' + eh(sinC(b)) + "</div></div>";
  window.cuerpoAviso = function (texto) {
    const guardado = [], aparta = h => "\u0001" + (guardado.push(h) - 1) + "\u0002";
    const t = arregla(texto).trim()
      .replace(/(^|\n)Antes: («[\s\S]*?»|\(sin texto\))\nAhora: («[\s\S]*?»)(?=\n|$)/, (m, n, a, b) => n + aparta(antesAhora(a, b)))
      .replace(/(^|\n)([^\n:«»]{2,40}): (vacío|«[^\n]*?») → («[^\n]*»)(?=\n|$)/g, (m, n, k, a, b) => n + aparta(antesAhora(a, b, k)))
      .replace(/(^|\n)(Mercancía añadida|Artículos añadidos)([^:\n]*): ([^\n]+)/g, (m, n, k, r, v) => n + aparta(campo(k + r, "<ul>" + v.split(/, (?=\d+ × )/).map(x => "<li>" + eh(x) + "</li>").join("") + "</ul>")))
      .replace(/(^|[\n ])(«[^»]{12,}»)(?=[.\s]|$)/g, (m, n, q) => n + aparta(cita(q)));
    return t.split(/(\u0001\d+\u0002)|\n/).filter(x => x && x.trim() && x.trim() !== ".").map(x => {
      const g = /^\u0001(\d+)\u0002$/.exec(x);
      return g ? guardado[+g[1]] : (/^(👉|⛔)/u.test(x.trim()) ? "<p class=\"ya\">" : "<p>") + marca(x.trim().replace(/^\. /, "")) + "</p>";
    }).join("");
  };
  // título, color y cuerpo de un aviso guardado como texto. tipo = avisos.tipo, o "cambio" para avisos_cambios_tienda
  window.leerAviso = function (texto, tipo) {
    const t = arregla(texto).trim(); let m;
    const r = (tit, tono, cuerpo) => ({ tit, tono, cuerpo });
    if ((m = /^Incidencia NUEVA abierta por la tienda \(de la orden ([\d/]+)\): ([\s\S]*?)(?:\n(Hay que reponer mercancía|Solo hay que ir a arreglarlo)\.)?$/.exec(t)))
      return r("⚠ Incidencia nueva", "rojo", campo("Qué ha pasado", cita(m[2])) + (m[3] ? campo("Qué hay que hacer", "<b>" + eh(m[3]) + "</b>") : "") + campo("Pedido entregado", "<b>" + eh(m[1]) + "</b>"));
    if (/^Incidencia ACEPTADA/.test(t)) return r("✔ Incidencia aceptada", "verde", "<p>La tienda dice que es correcta tal como está.</p>");
    if (/^Incidencia MODIFICADA/.test(t)) return r("✎ Incidencia modificada", "naranja", cuerpoAviso(t.replace(/^[^\n]*\n?/, "")) || "<p>La tienda la ha cambiado.</p>");
    if ((m = /^Tienda cambiada: (.*) → (.*)$/.exec(t))) return r("🏬 Tienda cambiada", "rojo", antesAhora(m[1], m[2]) + "<p>Comprueba que el pedido, los albaranes y el cliente son de la tienda nueva.</p>");
    if (tipo === "cambio") return /^Entrega urgente: /.test(t)
      ? r("💶 Precio puesto por la tienda", "morado", cuerpoAviso(t.replace(/^Entrega urgente: l/, "L")))
      : /^Pedido ANULADO/.test(t) ? r("🚫 La tienda ha anulado el pedido", "rojo", cuerpoAviso(t.replace(/^Pedido ANULADO[^.]*\.\s*/, "")))
      : /^Pedido RECUPERADO/.test(t) ? r("↩ La tienda ha recuperado el pedido", "naranja", cuerpoAviso(t.replace(/^Pedido RECUPERADO[^.]*\.\s*/, "")))
      : /^Pedido NUEVO/.test(t) ? r("🆕 Pedido nuevo de la tienda: revísalo", "azul", cuerpoAviso(t.replace(/^Pedido NUEVO[^.]*\.\s*/, "")))
      : /^Mercancía añadida/.test(t) ? r("➕ La tienda ha añadido mercancía", "naranja", cuerpoAviso(t))
      : r("🔄 La tienda ha cambiado la orden", "rojo", cuerpoAviso(t));
    if ((m = /^([\s\S]*?) ha adjuntado: ([\s\S]*)$/.exec(t))) return r("📎 Archivo nuevo", "naranja", campo("Archivo", "<b>" + eh(m[2]) + "</b>") + campo("Lo ha subido", eh(m[1])));
    if (tipo === "listo_agendar") return r("📅 Ya se puede agendar", "azul", "<p>" + marca(t) + "</p>");
    if (tipo === "orden_completa") return r("📦 Mercancía completa", "verde", "<p>" + marca(t.replace(/: orden completa\./, ".")) + "</p>");
    if (tipo === "valoracion_baja") return r("⭐ Valoración baja", "rojo", cuerpoAviso(t));
    if (tipo === "devolucion") return r(/^Lleva /.test(t) ? "⏳ Mercancía sin recoger" : "↩️ Devolución a fábrica", /^Lleva /.test(t) ? "naranja" : "morado", cuerpoAviso(t));
    if (tipo === "entrega_24_48") return r("🚚 Entrega urgente", "morado", cuerpoAviso(t));
    if (tipo === "reserva_fecha") return /ANULA la reserva/.test(t) ? r("🚫 La tienda ha anulado la reserva", "rojo", cuerpoAviso(t)) : r("📅 Reserva de fecha", "morado", cuerpoAviso(t));
    return r("🔔 Aviso", "gris", cuerpoAviso(t));
  };
  const cuando = d => d ? new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(", ", " · ") : "";
  // recuadro completo, para la ficha: franja de color con el título y la fecha, el cuerpo, quién, y los botones
  window.recuadroAviso = (a, d) => '<div class="avz" style="--t:' + TONO[a.tono] + '"><div class="avz-c"><b>' + eh(a.tit) + "</b><time>" + cuando(d.fecha) + '</time></div><div class="avz-b">' + a.cuerpo + "</div>" +
    (d.quien || d.extra || d.botones ? '<div class="avz-p">' + (d.quien ? "<span>👤 <b>" + eh(d.quien) + "</b></span>" : "") + (d.extra || "") + "<i></i>" + (d.botones || "") + "</div>" : "") + "</div>";
  // etiqueta de una línea que la tienda añadió cuando la orden ya existía (linorden.tienda_anadio_*, SQL 198)
  window.lineaDeTienda = l => l.tienda_anadio_quien ? '<div class="avz-lt">🏬 Añadido por la tienda<span>' + eh(l.tienda_anadio_quien) + (l.tienda_anadio_at ? " · " + cuando(l.tienda_anadio_at) : "") + "</span></div>" +
    (l.tienda_recoger && l.recibido !== "S" && !l.recibido_at ? '<div class="avz-lt" style="background:#6d28d9">📍 Hay que recogerla en la tienda</div>' : "") : "";
  // conversación del chat: separador por día, nombre en mayúsculas con su color, y la hora
  window.chatClaro = function (lista, soy) {
    let dia = "";
    return (lista || []).map(m => {
      const f = new Date(m.creado_en), d = f.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: f.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
      const sep = d !== dia ? '<div class="avz-dia"><span>' + eh(d) + "</span></div>" : ""; dia = d;
      const almma = m.autor_tipo === "almma";
      return sep + '<div class="avz-m ' + (almma ? "al" : "ti") + (m.autor_tipo === soy ? " mio" : "") + '"><div class="q"><b>' + eh(almma ? "ALMMA" + (m.autor_nombre ? " · " + m.autor_nombre : "") : "🏬 " + (m.autor_nombre || "Tienda")) + "</b><time>" +
        f.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) + "</time></div>" + eh(arregla(m.texto)) + "</div>";
    }).join("");
  };
  const estiloClaro = document.createElement("style");
  estiloClaro.textContent = ".avz{border:2px solid var(--t);border-radius:12px;overflow:hidden;background:#fff;margin-top:10px;font-size:15px;line-height:1.45;color:#231219}" +
    ".avz-c{display:flex;gap:4px 12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--t);color:#fff;padding:8px 14px}.avz-c b{font-size:15px;font-weight:800;text-transform:uppercase;letter-spacing:.04em}.avz-c time{font-size:13px;font-weight:600;text-transform:uppercase}" +
    ".avz-b{padding:12px 14px}.avz-b>*+*,.av-f .avz-x>*+*{margin-top:10px!important}.avz-b p,.av-f .avz-x p{margin:0;overflow-wrap:anywhere}.avz-b p.ya,.av-f .avz-x p.ya{font-weight:800;color:var(--t)}" +
    ".avz-p{display:flex;gap:8px 16px;align-items:center;flex-wrap:wrap;border-top:1px solid #e5dccf;background:#fcf9f2;padding:8px 14px;font-size:14px}.avz-p i{flex:1}" +
    ".avz-l>span,.avz-ba span,.avz-ba h6{display:block;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#54454d;margin:0 0 3px}.avz-l ul{margin:0;padding:0;list-style:none}.avz-l li{font-weight:700;padding:3px 0}.avz-l li+li{border-top:1px solid #e5dccf}" +
    ".avz-q{border-left:4px solid #a3949b;background:#f6f1e7;border-radius:0 8px 8px 0;padding:8px 12px;white-space:pre-line;overflow-wrap:anywhere;font-size:15px}" +
    ".avz-ba{display:grid;grid-template-columns:1fr 1fr;gap:8px}.avz-ba h6{grid-column:1/-1;margin:0}.avz-ba>div{border-radius:8px;padding:8px 12px;white-space:pre-line;overflow-wrap:anywhere}.avz-ba .a{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d}.avz-ba .b{background:#f0fdf4;border:1px solid #86efac;color:#14532d;font-weight:600}.avz-ba .a span{color:#b91c1c}.avz-ba .b span{color:#15803d}" +
    ".avz-t{display:flex;gap:4px 10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.avz-t b{background:var(--t);color:#fff;border-radius:6px;padding:4px 10px;font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em}.avz-t time{color:#54454d;font-size:13px;font-weight:600}" +
    ".avz-lt{display:table;margin-top:5px;background:#c2410c;color:#fff;border-radius:6px;padding:3px 8px;font-size:13px;line-height:1.35;font-weight:800;text-transform:uppercase;letter-spacing:.03em}.avz-lt span{font-weight:600;text-transform:none;letter-spacing:0;margin-left:6px;display:inline-block}" +
    ".avz-h{margin-top:10px;border:1px solid #a3949b;border-radius:12px;padding:8px 14px;background:#fcf9f2}.avz-h summary{cursor:pointer;font-weight:800;font-size:13.5px;text-transform:uppercase;letter-spacing:.03em;color:#43333b}" +
    ".avz-dia{display:flex;align-items:center;gap:10px;color:#54454d;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin:8px 0 2px}.avz-dia:before,.avz-dia:after{content:'';flex:1;border-top:1px solid #cdc0b3}" +
    ".avz-m{max-width:82%;align-self:flex-start;padding:9px 14px 11px;border-radius:12px;font-size:15px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;color:#0f172a;border:1px solid #fdba74;border-left:5px solid #ea580c;background:#fff7ed}.avz-m.al{border-color:#93c5fd;border-left-color:#2563eb;background:#eff6ff}.avz-m.mio{align-self:flex-end}" +
    ".avz-m .q{display:flex;gap:16px;justify-content:space-between;align-items:baseline;margin-bottom:3px}.avz-m .q b{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#c2410c}.avz-m.al .q b{color:#104f80}.avz-m .q time{font-size:12.5px;font-weight:600;color:#54454d}" +
    "@media(max-width:560px){.avz-ba{grid-template-columns:1fr}.avz-m{max-width:94%}}";
  document.head.appendChild(estiloClaro);

  if (window.top !== window) return;
  const TIPOS_OFICINA = [
    { id: "fechas", ico: "📅", t: "Fechas", c: "#be123c", d: "Días de montaje que pasaron sin apuntarse, citas sin contestar, fechas límite y recordatorios de mañana. No se marcan como vistos: cada uno se quita solo al resolverlo." },
    { id: "incid", ico: "⚠️", t: "Incidencias", c: "#dc2626", d: "Incidencias que abre, acepta o cambia una tienda." },
    { id: "chat", ico: "💬", t: "Mensajes", c: "#1666a3", d: "Mensajes de las tiendas sin leer. Se quitan solos al leerlos en la orden." },
    { id: "urg", ico: "🚚", t: "Urgentes y reservas", c: "#7c3aed", d: "Entregas en 24–48 h y reservas de fecha." },
    { id: "cambios", ico: "✏️", t: "Pedidos nuevos y cambios", c: "#c2410c", d: "Los pedidos que crean las tiendas, para revisarlos. Lo que las tiendas cambian o añaden en las órdenes, cambios de tienda y archivos que suben." },
    { id: "listas", ico: "📦", t: "Completas: avisar a la tienda", c: "#15803d", d: "Ha llegado toda la mercancía y falta decírselo a la tienda. Pulsa «📣 Avisar a la tienda»: «✔ Visto» solo quita el aviso, no le manda nada. Se quitan solas cuando la orden tiene día de montaje. No es el número de órdenes sin agendar: ese está en la Agenda." },
    { id: "cli", ico: "🙋", t: "Clientes", c: "#0f766e", d: "Respuestas a la cita del montaje y valoraciones bajas." },
    { id: "dev", ico: "↩️", t: "Devoluciones", c: "#6d28d9", d: "Mercancía para devolver a fábrica que lleva demasiado tiempo en el almacén: hay que avisar a la tienda o ya se puede tirar. Se quitan solos al hacerlo." },
    { id: "serv", ico: "🔧", t: "Servicios del montador", c: "#a16207", d: "Lo que el montador ha hecho de más. Se quitan con «✔ Visto»." },
  ];
  // lo que ve una TIENDA (administrador y vendedores; qué órdenes, lo decide la base de datos)
  const TIPOS_TIENDA = [
    { id: "incid", ico: "⚠️", t: "Incidencias", c: "#dc2626", d: "ALMMA ha escrito qué ha pasado: di si es correcto o modifícalo." },
    { id: "chat", ico: "💬", t: "Mensajes", c: "#1666a3", d: "Mensajes de ALMMA sin leer. Se quitan solos al abrir el pedido." },
    { id: "urg", ico: "🚚", t: "Urgentes y reservas", c: "#7c3aed", d: "Respuestas de ALMMA a tus entregas en 24–48 h y a tus reservas de fecha." },
    { id: "listas", ico: "📦", t: "Pedidos completos", c: "#15803d", d: "Toda la mercancía está en el almacén y aún no se ha montado." },
    { id: "dev", ico: "↩️", t: "Devoluciones", c: "#6d28d9", d: "Mercancía de tus pedidos que se devuelve a la fábrica." },
    { id: "val", ico: "🙁", t: "Clientes descontentos", c: "#b45309", d: "Clientes que dicen que el montaje ha ido mal. ALMMA también lo sabe." },
  ];
  let TIPOS = TIPOS_OFICINA, tienda = false, soyAdmin = false, miDep = null;
  const CADA = 90000, COPIA = "almma_avisos_copia";   // al pasar de una pantalla a otra se enseña lo de hace un momento: son doce consultas
  let cli, yo = null, listas = {}, fallos = {}, fichas = {}, abierto = null, filtro = "", cargado = false, turno = 0;

  const limpio = arregla;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fh = d => d ? new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const dia = d => d ? new Date(String(d).length === 10 ? d + "T12:00" : d).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }) : "";
  const clave = x => x.anyo + "/" + x.orden;
  // lo que cuenta en el número: lo que pide hacer o mirar algo (lo que solo está «en marcha» se ve en la lista, pero no suma)
  const pendientes = id => (listas[id] || []).filter(f => !f.enMarcha);
  const numero = id => fallos[id] && !pendientes(id).length ? "⚠" : pendientes(id).length;

  async function ok(p) { const r = await p; if (r.error) throw r.error; return r.data || []; }
  // junta en una sola ficha todo lo de la misma orden. Cada texto lleva su título y color (tit, tono) o, si es un aviso guardado, su tipo: el título lo pone leerAviso()
  function agrupar() {
    const m = new Map();
    return {
      pon(x, texto, fecha, extra) {
        const k = clave(x); if (!m.has(k)) m.set(k, { anyo: x.anyo, orden: x.orden, textos: [], ids: { avisos: [], cambios: [], serv: [], citas: [] }, fecha: "", enMarcha: true });
        const f = m.get(k), e = extra || {};
        const igual = texto && f.textos.find(z => z.t === texto && z.tit === e.tit);
        if (igual) { if ((fecha || "") > (igual.f || "")) igual.f = fecha; } else if (texto) f.textos.push({ t: texto, f: fecha, tit: e.tit, tono: e.tono, tipo: e.tipo, quien: e.quien, pie: e.pie });
        if (e.id) f.ids[e.id[0]].push(e.id[1]);
        if (!e.enMarcha) f.enMarcha = false;
        if (e.rojo) f.rojo = true;
        if (e.responder) f.responder = true;
        if (e.enlace) { f.enlace = e.enlace; f.enlaceT = e.enlaceT; }
        if (e.cerca != null) f.cerca = Math.min(e.cerca, f.cerca == null ? 1e9 : f.cerca);   // 📅 Fechas: primero lo más cercano
        if (e.tab) f.tab = e.tab;
        if ((fecha || "") > f.fecha) f.fecha = fecha;
        return f;
      },
      lista: () => [...m.values()].sort((a, b) => (!!b.responder - !!a.responder) || (a.enMarcha - b.enMarcha) || (!!b.rojo - !!a.rojo) || ((a.cerca == null ? 0 : a.cerca) - (b.cerca == null ? 0 : b.cerca)) || (b.fecha > a.fecha ? 1 : -1))
    };
  }

  async function equipos(pares, D) {   // {"aaaa/n": "Equipo 1 (Luis / Pepe)"}
    const out = {}; if (!pares.length) return out;
    const [om, mo, eq] = D ? [D.equipos_orden, D.montadores, D.equipos] : await Promise.all([
      ok(cli.from("ordenes_montadores").select("anyo, orden, montador_id").in("anyo", [...new Set(pares.map(p => p.anyo))]).in("orden", [...new Set(pares.map(p => p.orden))])),
      ok(cli.from("montadores").select("id, nombre")), ok(cli.from("equipos_montaje").select("nombre, montadores"))]);
    const nom = {}, por = {}; mo.forEach(m => nom[m.id] = m.nombre);
    om.forEach(r => (por[clave(r)] ||= []).push(r.montador_id));
    Object.entries(por).forEach(([k, ids]) => {
      const s = [...ids].sort().join(","), e = eq.find(x => [...(x.montadores || [])].sort().join(",") === s), gente = ids.map(i => nom[i] || "?").join(" / ");
      out[k] = e ? e.nombre + " (" + gente + ")" : gente;
    });
    return out;
  }

  // la tienda: avisos para ella, mensajes de ALMMA sin leer e incidencias que ha escrito ALMMA y aún no ha contestado
  async function cargarTienda(de) {
    // sin «ordenes» = un vendedor que no puede abrir ese pedido: no se le enseña
    const pAvisos = ok(cli.from("avisos").select("id, tipo, anyo, orden, texto, creado_en, ordenes(dependiente_id, fecha_montaje, estado)").eq("para", "tienda").is("atendido_en", null).order("creado_en", { ascending: false }).limit(1000)).then(l => l.filter(a => a.ordenes));
    const pon = (g, a) => { const f = g.pon(a, limpio(a.texto), a.creado_en, { id: ["avisos", a.id], tipo: a.tipo });
      // SQL 159: lo quita el vendedor de ese pedido o el administrador de la tienda
      f.candado = !(soyAdmin || (miDep && a.ordenes && a.ordenes.dependiente_id === miDep)); };
    const montada = o => !!o && (!!o.fecha_montaje || ["completado", "terminado_incidencia"].includes(o.estado));
    await Promise.all([
      de("listas", async g => (await pAvisos).filter(a => a.tipo === "orden_completa" && !montada(a.ordenes)).forEach(a => pon(g, a))),
      de("urg", async g => (await pAvisos).filter(a => !["orden_completa", "valoracion_baja", "devolucion"].includes(a.tipo)).forEach(a => pon(g, a))),
      de("dev", async g => (await pAvisos).filter(a => a.tipo === "devolucion").forEach(a => pon(g, a))),
      de("val", async g => (await pAvisos).filter(a => a.tipo === "valoracion_baja").forEach(a => pon(g, a))),
      de("chat", async g => (await ok(cli.from("mensajes_orden").select("anyo, orden, autor_nombre, texto, creado_en").is("leido_en", null).eq("autor_tipo", "almma").order("creado_en").limit(500)))
        .forEach(m => g.pon(m, "«" + limpio(m.texto) + "»", m.creado_en, { tit: "💬 ALMMA" + (m.autor_nombre ? " · " + m.autor_nombre : ""), tono: "azul" }))),
      de("incid", async g => {
        const [io, ca] = await Promise.all([ok(cli.from("incidencias_orden").select("anyo, orden, anyo_origen, orden_origen, que_paso, creado_at, ordenes(fecha_montaje, estado)").is("aceptada_at", null)),
          ok(cli.from("incidencias_orden_cambios").select("anyo, orden, de_tienda, cuando").order("cuando"))]);
        const ult = {}; ca.forEach(c => ult[clave(c)] = c);
        // si lo último lo escribió la propia tienda, le toca a ALMMA: no es un aviso para ella
        io.filter(i => (i.que_paso || "").trim() && !montada(i.ordenes) && !(ult[clave(i)] || {}).de_tienda).forEach(i =>
          g.pon(i, "«" + limpio(i.que_paso) + "»\n👉 ¿Es correcto? Acéptalo o modifícalo.", (ult[clave(i)] || {}).cuando || i.creado_at, { tit: "⚠ Incidencia" + (i.orden_origen ? " del pedido " + i.anyo_origen + "/" + i.orden_origen : ""), tono: "rojo" }));
      }),
    ]);
  }

  async function cargar() {
    const mio = ++turno, L = {}, F = {};
    const de = async (id, hacer) => { const g = agrupar(); try { await hacer(g); } catch (e) { F[id] = e.message || String(e); console.warn("avisos " + id + ":", F[id]); } L[id] = g.lista(); };
    await (tienda ? cargarTienda(de) : cargarOficina(de));
    await cargarFichas(L);
    if (mio !== turno) return;   // ha empezado otra carga más nueva
    listas = L; fallos = F; cargado = true; pintar();
    if (!Object.keys(F).length) try { sessionStorage.setItem(COPIA, JSON.stringify({ yo, t: Date.now(), L, fichas })); } catch (e) {}
  }

  // todo en una sola petición (SQL 264). Si falla, null: se pide cada cosa por su lado, como antes, y si falla una solo se marca ese tipo
  let sinJunto = false;
  async function pedirJunto() {
    if (sinJunto) return null;
    const { data, error } = await cli.rpc("avisos_de_la_oficina");
    if (!error && data) return data;
    if (error && error.code === "PGRST202") sinJunto = true;   // la base todavía no la tiene
    return null;
  }

  function ponFecha(g, x) {
    const d = dia(x.fecha), h = /^\d\d:/.test(x.hora || "") ? " · " + x.hora : "", hace = -x.dias, quedan = x.dias < 0 ? "Hace " + hace + (hace === 1 ? " día" : " días") + "." : x.dias === 0 ? "Es hoy." : x.dias === 1 ? "Es mañana." : (x.quedan === 1 ? "Queda 1 día laborable." : "Quedan " + x.quedan + " días laborables.");
    const m = { tono: x.nivel, rojo: x.nivel === "rojo", enMarcha: x.nivel === "gris", cerca: x.dias >= 0 ? x.dias : 1000 - x.dias }, poner = "agenda.html?urgente=" + x.anyo + "/" + x.orden;   // lo pasado, detrás de lo que aún tiene remedio
    if (x.clase === "pasado") return g.pon(x, "Se iba a montar el " + d + (x.dias < -300 ? " de " + x.fecha.slice(0, 4) : "") + h + " y no consta que se haya hecho. " + quedan + "\n👉 Si se montó, apúntalo en Montaje. Si no, dale otro día.", null, { ...m, tit: "📅 El día pasó: ¿se montó?", tab: "tab_montaje" });
    if (x.clase === "recordatorio") return g.pon(x, "Se monta el " + d + h + ".\n👉 Falta enviarle el recordatorio.", null, { ...m, tit: "🔔 Recordatorio sin enviar", enlace: "agenda.html?vista=rec", enlaceT: "🔔 Enviar recordatorios" });
    if (x.clase === "sin_contestar") return g.pon(x, "Cita del " + d + h + ". " + quedan + "\n👉 " + (x.detalle === "no" ? "Dijo que no le va bien: dale otro día." : x.dias < 0 ? "Ese día ya pasó sin confirmarse: dale otro día." : x.detalle === "sin_avisar" ? "Falta avisar al cliente." : x.nivel === "gris" ? "Esperando a que conteste." : "No ha contestado: llámale. Sin su sí, no está confirmada."), null, { ...m, tit: x.dias < 0 ? "⌛ Cita pasada sin confirmar" : x.detalle === "sin_avisar" ? "📲 Cita sin avisar" : "⏳ Cita sin confirmar", enlace: poner, enlaceT: "📒 Abrir en la Agenda" });
    g.pon(x, "Hay que entregarla el " + d + " como muy tarde. " + quedan + "\n👉 " + (x.detalle === "tarde" ? "Tiene día puesto DESPUÉS del límite: el " + dia(x.hora) + "." : x.detalle === "falta_mercancia" ? "Sin día, y falta mercancía por recibir: reclámala." : "Está completa: ponle día."), null, { ...m, tit: "⏰ Fecha límite", tab: "tab_montaje", ...(x.detalle === "falta_mercancia" ? {} : { enlace: poner, enlaceT: "📒 Abrir en la Agenda" }) });
  }

  async function cargarOficina(de) {
    const D = await pedirJunto(), lee = (que, pide) => D ? Promise.resolve(D[que]) : ok(pide());   // las mismas columnas que en avisos_de_la_oficina(): si cambia una, cambiar la otra
    // cada tipo depende de sus consultas: si una falla, solo se marca ese tipo
    const pAvisos = lee("avisos", () => cli.from("avisos").select("id, tipo, anyo, orden, texto, creado_en, ordenes(fecha_prev_montaje, fecha_montaje, estado, cierre_motivo, tienda_avisada_completa_en)").eq("para", "staff").is("atendido_en", null).order("creado_en", { ascending: false }).limit(500));
    const pCambios = lee("cambios", () => cli.from("avisos_cambios_tienda").select("id, anyo, orden, detalle, quien, creado_at, fecha_prev_montaje, horamont").eq("visto", false).order("creado_at", { ascending: false }).limit(500));
    const ponAvisos = (g, lista, tipos) => lista.filter(a => tipos.includes(a.tipo)).forEach(a => { const f = g.pon(a, limpio(a.texto), a.creado_en, { id: ["avisos", a.id], tipo: a.tipo });
      if (a.tipo === "orden_completa" && !(a.ordenes && a.ordenes.tienda_avisada_completa_en)) f.sinAvisar = true; });   // nadie se lo ha dicho a la tienda
    const ponCambio = (g, x) => {
      g.pon(x, x.detalle, x.creado_at, { id: ["cambios", x.id], tipo: "cambio", quien: x.quien, pie: x.fecha_prev_montaje ? "📅 Cita que tenía: " + dia(x.fecha_prev_montaje) + (x.horamont ? " · " + x.horamont : "") : "" });
    };
    const esIncid = x => /^Incidencia/i.test(x.detalle || "");
    await Promise.all([
      // 📅 fechas que vigilar (SQL 265): qué sale y de qué color lo decide la base de datos
      de("fechas", async g => {
        let l = D && D.fechas; if (!l) { const r = await cli.rpc("fechas_a_vigilar"); if (r.error && r.error.code !== "PGRST202") throw r.error; l = r.data || []; }   // PGRST202: la base todavía no la tiene
        l.forEach(x => ponFecha(g, x));
      }),
      de("incid", async g => (await pCambios).filter(esIncid).forEach(x => ponCambio(g, x))),
      de("cambios", async g => { const [a, c] = await Promise.all([pAvisos, pCambios]); c.filter(x => !esIncid(x)).forEach(x => ponCambio(g, x));
        // cualquier tipo de aviso nuevo que no esté repartido en otra lista sale aquí, para que no se pierda
        const otros = ["orden_completa", "listo_agendar", "entrega_24_48", "reserva_fecha", "valoracion_baja"];
        a.filter(x => !otros.includes(x.tipo)).forEach(x => g.pon(x, x.texto, x.creado_en, { id: ["avisos", x.id], tipo: x.tipo })); }),
      // con día de montaje (o ya montada o cerrada) sobra; si se le quita la cita, vuelve a salir (Arturo, 21-12-2026)
      de("listas", async g => ponAvisos(g, (await pAvisos).filter(a => { const o = a.ordenes; return !o || !(o.fecha_prev_montaje || o.fecha_montaje || o.cierre_motivo || ["completado", "terminado_incidencia"].includes(o.estado)); }), ["orden_completa", "listo_agendar"])),
      de("chat", async g => (await lee("chat", () => cli.from("mensajes_orden").select("anyo, orden, autor_nombre, texto, creado_en").is("leido_en", null).neq("autor_tipo", "almma").order("creado_en").limit(500)))
        .forEach(m => g.pon(m, "«" + m.texto + "»", m.creado_en, { tit: "💬 " + (m.autor_nombre || "La tienda"), tono: "azul" }))),
      de("urg", async g => {
        const [a, ent, res] = await Promise.all([pAvisos,
          lee("urgentes", () => cli.from("entregas_24_48").select("anyo, orden, estado, limite_hasta, plazo_horas, solicitada_at, solicitada_quien, respondida_at, enviada_at, propuesta_at, ordenes(fecha_montaje)").in("estado", ["solicitada", "propuesta", "aceptada", "confirmada"])),
          lee("reservas", () => cli.rpc("reservas_fecha_oficina"))]);
        const hora = Date.now(), FR = { manana: "por la mañana", tarde: "por la tarde" };
        ent.filter(e => !(e.ordenes && e.ordenes.fecha_montaje)).forEach(e => {
          const T = (tono, mas) => ({ tit: "🚚 Entrega urgente" + (e.plazo_horas ? " en " + e.plazo_horas + " h" : ""), tono, ...mas });
          if (e.estado === "solicitada") g.pon(e, "La pide " + (e.solicitada_quien || "la tienda") + ".\n👉 RESPONDE SÍ O NO.", e.solicitada_at, T("rojo", { responder: true, rojo: true }));
          else if (e.estado === "propuesta") { const env = e.enviada_at || (e.solicitada_at && e.respondida_at);
            g.pon(e, env ? "Esperando respuesta de la tienda." : "👉 Falta enviar la condición a la tienda.", env || e.propuesta_at, T(env ? "gris" : "naranja", { enMarcha: !!env })); }
          else if (e.estado === "aceptada") g.pon(e, "La tienda la acepta.\n👉 Falta confirmársela.", e.propuesta_at, T("naranja"));
          else { const tarde = new Date(e.limite_hasta) < hora; g.pon(e, (tarde ? "⛔ FUERA DE PLAZO: era hasta el " : "Confirmada. Montar antes del ") + fh(e.limite_hasta) + ".", null, T(tarde ? "rojo" : "verde", { rojo: tarde, enMarcha: !tarde })); }
        });
        res.filter(r => ["solicitada", "reservada"].includes(r.estado) && !r.fecha_montaje).forEach(r => {
          const q = r.equipo ? "Equipo: " + r.equipo + "\n" : "", T = (tono, mas) => ({ tit: "📅 Reserva " + dia(r.fecha) + " · " + (FR[r.franja] || "mañana o tarde"), tono, ...mas });
          if (r.estado === "solicitada") g.pon(r, q + "La pide " + (r.solicitada_quien || "la tienda") + ".\n👉 RESPONDE SÍ O NO.", r.solicitada_at, T("rojo", { responder: true, rojo: true }));
          else if (r.aviso) g.pon(r, q + "Falta mercancía y es mañana o antes.\n👉 Cobra o mueve la fecha.", r.reservada_at, T("rojo", { rojo: true }));
          else g.pon(r, q + (r.falta_mercancia ? "Aún falta mercancía." : "Mercancía en el almacén."), r.reservada_at, T(r.falta_mercancia ? "naranja" : "verde", { enMarcha: true }));
        });
        // los avisos de texto, menos las solicitudes: si siguen sin responder ya salen arriba, y si se respondieron o anularon ya no hay que hacer nada
        a.filter(x => (x.tipo === "entrega_24_48" || x.tipo === "reserva_fecha") && !/ (solicita la ENTREGA|pide (la )?(reserva|RESERVA))/.test(x.texto)).forEach(x => g.pon(x, x.texto, x.creado_en, { id: ["avisos", x.id], tipo: x.tipo }));
      }),
      de("cli", async g => {
        const [a, nm, ci] = await Promise.all([pAvisos, lee("no_montado", () => cli.from("ordenes").select("anyo, orden, no_montado").not("no_montado", "is", null).limit(200)), lee("citas", () => cli.from("citas_montaje").select("id, anyo, orden, fecha_hora, estado, intento_anular_at, respuesta_cliente, respuesta_at, respuesta_preferencia, respuesta_comentario, nota_cliente, nota_cliente_at").eq("respuesta_nueva", true).neq("estado", "cancelada"))]);
        // 🚪 no montado por causa del cliente (SQL 225): se quita al darle otro día o quitar la marca en la ficha
        nm.forEach(o => { const m = o.no_montado; g.pon(o, m.motivo + " (" + dia(m.dia) + ")." + (m.nota ? "\n«" + m.nota + "»" : "") + "\n👉 Hay que darle otro día.", m.at, { tit: "🚪 NO MONTADO", tono: "rojo", rojo: true, quien: m.quien }); });
        ci.forEach(c => {
          const e = { id: ["citas", c.id], enlace: "agenda.html?respuestas=1" }, cu = "Cita del " + dia(c.fecha_hora) + "."; let algo = false;
          const p = (tit, tono, t, f) => { algo = true; g.pon(c, t, f, { ...e, id: g.puesta === c.id ? null : e.id, rojo: tono === "rojo", tit, tono }); g.puesta = c.id; };
          if (c.intento_anular_at) p("🚫 Quiere anular o cambiar la cita", "rojo", cu, c.intento_anular_at);
          if (c.respuesta_cliente === "no") p("📆 No le va bien", "rojo", cu + (c.respuesta_preferencia ? "\nPrefiere: " + c.respuesta_preferencia + "." : "") + (c.respuesta_comentario ? "\n«" + c.respuesta_comentario + "»" : ""), c.respuesta_at);
          if (c.respuesta_cliente === "si") p("✅ Le va bien", "verde", cu, c.respuesta_at);
          if (c.nota_cliente) p("💬 Nos avisa de algo", "azul", "«" + c.nota_cliente + "»", c.nota_cliente_at);
          if (!algo) p("🙋 Ha contestado", "azul", cu, c.respuesta_at);
        });
        a.filter(x => x.tipo === "valoracion_baja").forEach(x => g.pon(x, x.texto, x.creado_en, { id: ["avisos", x.id], rojo: true, tipo: x.tipo }));
      }),
      // devoluciones a fábrica (SQL 253): no hay aviso guardado, se miran los días que llevan. Las que no vienen de una orden van con año 0
      de("dev", async g => (await lee("devoluciones", () => cli.rpc("devoluciones_con_plazo"))).forEach((x, i) => {
        const t = x.tirar_desde <= new Date().toLocaleDateString("sv"), o = x.orden ? x : { anyo: 0, orden: i + 1 }; if (!x.orden) fichas[clave(o)] = { cli: x.cliente || "Sin orden", loc: "", tienda: x.tienda || "" };
        g.pon(o, String(Number(x.cantidad)) + " × " + x.descripcion + ".\n" + (x.avisada_at ? "Tienda avisada." : "👉 Falta avisar a la tienda.") + (t ? "\n👉 Ya se puede tirar." : ""), null, { tit: "↩️ Lleva " + x.dias + " días en el almacén", tono: t ? "rojo" : "naranja", rojo: t }).ver ||= x.id;
      })),
      de("serv", async g => {
        const s = await lee("servicios", () => cli.from("servicios_orden").select("id, anyo, orden, concepto, cantidad, descripcion, creado_en").eq("revisado", false).order("creado_en").limit(500));
        const eq = await equipos(s, D).catch(() => ({}));
        s.forEach(x => { const f = g.pon(x, (x.concepto === "Recogida" ? "Recogida: " + (x.descripcion || "Otros") : x.concepto === "Otros" || !x.concepto ? (x.descripcion || "Otros") : x.concepto) + " × " + (x.cantidad == null ? 1 : x.cantidad), x.creado_en, { id: ["serv", x.id], tit: "🔧 Ha hecho de más", tono: "naranja" });
          f.equipo = eq[clave(x)] || "sin equipo"; });
      }),
    ]);
  }

  // cliente, tienda y población de cada orden
  async function cargarFichas(L) {
    const faltan = new Map(); Object.values(L).flat().forEach(f => { if (!fichas[clave(f)]) (faltan.get(f.anyo) || faltan.set(f.anyo, new Set()).get(f.anyo)).add(f.orden); });
    await Promise.all([...faltan].map(async ([a, ns]) => {
      const t = [...ns];
      for (let i = 0; i < t.length; i += 200) try { (await ok(cli.from("ordenes").select("anyo, orden, nombre_cli, localidad_cli, tiendas(nombre, nombre_comercial)").eq("anyo", a).in("orden", t.slice(i, i + 200))))
        .forEach(o => fichas[clave(o)] = { cli: o.nombre_cli || "", loc: o.localidad_cli || "", tienda: (o.tiendas && (o.tiendas.nombre_comercial || o.tiendas.nombre)) || "" }); } catch (e) { console.warn("avisos, órdenes:", e.message); }
    }));
  }

  /* ---------- pantalla ---------- */
  const CSS = "#avisos_oficina{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 24px 0}main #avisos_oficina{margin:0 0 18px}#avisos_oficina:empty{display:none}" +
    ".av-b{display:inline-flex!important;align-items:center;gap:7px;border:1px solid #cdc0b3!important;background:#fff!important;color:#6f5f67!important;border-radius:999px!important;padding:7px 13px!important;font:600 13.5px -apple-system,'Segoe UI',Arial,sans-serif!important;cursor:pointer;box-shadow:none!important;margin:0!important;width:auto!important}" +
    ".av-b b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:11px;padding:0 6px;background:#e5dccf;color:#6f5f67;font-size:12.5px}" +
    ".av-b.hay{color:var(--c)!important;border-color:var(--c)!important}.av-b.hay b{background:var(--c);color:#fff}.av-b.sel{background:var(--c)!important;border-color:var(--c)!important;color:#fff!important}.av-b.sel b{background:#fff;color:var(--c)}" +
    ".av-b:hover{filter:brightness(.96)}" +
    "#av_campana{position:relative;cursor:pointer;white-space:nowrap}#av_campana b{display:none;margin-left:5px;background:#dc2626;color:#fff;border-radius:10px;padding:1px 7px;font-size:12px}#av_campana.hay b{display:inline-block}#av_campana.suelta{position:fixed;right:16px;bottom:30px;z-index:10000;border:1px solid #104f80;background:#104f80;color:#fff;border-radius:999px;padding:10px 14px;font-size:15px}" +
    "#av_velo{display:none;position:fixed;inset:0;z-index:2147483100;background:rgba(15,23,42,.4)}#av_velo.ver{display:block}" +
    "#av_panel{position:absolute;top:0;right:0;bottom:0;width:min(680px,100vw);background:#fcf9f2;display:flex;flex-direction:column;box-shadow:-8px 0 30px rgba(0,0,0,.25);font:14px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#3d2430;text-align:left}" +
    "#av_panel .cab{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#fff}#av_panel .cab strong{flex:1;font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:.02em;color:var(--c)}" +
    "#av_panel .tipos{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px;background:#fff;border-bottom:1px solid #e5dccf}" +
    "#av_panel .sub{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 4px}#av_panel .sub span{flex:1 1 220px;color:#54454d;font-size:13px}" +
    "#av_panel .sub select{max-width:210px;width:auto;padding:6px 8px;border:1px solid #cdc0b3;border-radius:8px;background:#fff;font-size:13px}" +
    "#av_lista{flex:1;overflow-y:auto;padding:8px 16px 40px}#av_lista h4{margin:16px 0 4px;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:#6f5f67}" +
    ".av-f{background:#fff;border:1px solid #cdc0b3;border-left:7px solid var(--c);border-radius:12px;padding:14px 16px;margin:12px 0;box-shadow:0 2px 6px rgba(15,23,42,.07)}.av-f.marcha{border-left-color:#a3949b;box-shadow:none}" +
    ".av-f .q{font-size:18px;font-weight:800;color:#231219;text-transform:uppercase;line-height:1.25}.av-f .s{display:flex;flex-wrap:wrap;gap:4px 0;color:#43333b;font-size:14px;margin-top:4px}.av-f .s>span+span{border-left:1px solid #a3949b;margin-left:10px;padding-left:10px}.av-f .s .n{font-weight:800;color:#231219;text-transform:uppercase}" +
    ".av-f .x{margin-top:12px;padding-top:12px;border-top:1px solid #cdc0b3;font-size:15px;color:#231219}.av-f .x.sigue{border-top-style:dashed;margin-top:8px;padding-top:8px}.av-f .avz-x{margin-top:8px}.av-f .x.sigue .avz-x{margin-top:2px}.av-f .pie{display:flex;flex-wrap:wrap;gap:4px 16px;color:#43333b;font-size:14px;font-weight:600}" +
    ".av-f .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}" +
    "#av_panel .bt{border:1px solid #cdc0b3;background:#fff;color:#43333b;border-radius:8px;padding:7px 13px;font:600 13px -apple-system,'Segoe UI',Arial,sans-serif;cursor:pointer;text-decoration:none;margin:0;width:auto}#av_panel .bt.p{background:#1666a3;border-color:#1666a3;color:#fff}#av_panel .bt.av{background:#15803d;border-color:#15803d;color:#fff}#av_panel .bt:disabled{opacity:.5}" +
    "#av_panel .vacio{text-align:center;color:#6f5f67;padding:44px 10px;font-size:15px}#av_panel .mal{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;padding:9px 12px;margin:8px 0}" +
    "@media(max-width:700px){#avisos_oficina{margin:10px 12px 0}.av-b{padding:6px 10px!important;font-size:13px!important}}@media print{#avisos_oficina,#av_campana,#av_velo{display:none!important}}";

  // con una orden abierta en la mitad derecha (lado.js o la Agenda), la bandeja se queda en la izquierda (31-12-2026, petición de Arturo).
  // Va en su propio estilo «lado_…» porque lado.js encoge las demás normas. Por debajo de #doc_izq: un documento de la orden la tapa hasta cerrarlo
  const ANCHO = /agenda/.test(location.pathname) ? 1000 : 800;   // desde qué ancho sale la orden en media pantalla
  const CSS_LADO = "@media(min-width:" + ANCHO + "px){body.con-lado #av_velo.ver{right:auto;width:50vw;z-index:99988;background:none}body.con-lado #av_velo #av_panel{width:100%;box-shadow:none}body.lado-todo #av_velo.ver{display:none}}";
  const cuantas = n => n ? n + (tienda ? (n === 1 ? " pedido" : " pedidos") : (n === 1 ? " orden" : " órdenes")) + " por mirar" : "Nada pendiente";
  const globoTipo = t => t.ico + " " + t.t + "\n" + t.d + (cargado ? "\n" + (fallos[t.id] ? "⚠ No se ha podido cargar todo" : cuantas(pendientes(t.id).length)) : "");
  // en la tienda solo salen los tipos que tienen algo: una fila de «Incidencias» y «Urgentes» a cero alarma sin motivo (Arturo, 20-12-2026)
  const aLaVista = () => tienda ? TIPOS.filter(t => cargado && (pendientes(t.id).length || fallos[t.id] || abierto === t.id)) : TIPOS;
  const botones = () => aLaVista().map(t => { const n = cargado ? numero(t.id) : "…"; return '<button type="button" class="av-b' + (n && n !== "…" ? " hay" : "") + (abierto === t.id ? " sel" : "") + '" style="--c:' + t.c + '" data-tipo="' + t.id + '" data-globo="' + esc(globoTipo(t)) + '">' + t.ico + " " + t.t + " <b>" + n + "</b></button>"; }).join("");

  function pintar() {
    if (deQuien && deQuien.closest(".av-b,#av_campana")) quitarGlobo();
    const fila = document.getElementById("avisos_oficina"); if (fila) fila.innerHTML = botones();
    const camp = document.getElementById("av_campana");
    if (camp) { const n = TIPOS.reduce((s, t) => s + pendientes(t.id).length, 0); camp.querySelector("b").textContent = n; camp.classList.toggle("hay", !!n);
      camp.dataset.globo = "🔔 Avisos\n" + (n ? TIPOS.filter(t => pendientes(t.id).length).map(t => t.ico + " " + t.t + ": " + pendientes(t.id).length).join("\n") : "Nada pendiente"); }
    if (abierto) pintarPanel();
  }
  function pintarPanel() {
    const t = TIPOS.find(x => x.id === abierto), lista = listas[abierto] || [], P = document.getElementById("av_panel");
    P.style.setProperty("--c", t.c);
    P.querySelector(".tipos").innerHTML = botones(); P.querySelector(".cab strong").textContent = t.ico + " " + t.t;
    const tiendas = [...new Set(lista.map(f => (fichas[clave(f)] || {}).tienda).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    if (filtro && !tiendas.includes(filtro)) filtro = "";
    const ver = lista.filter(f => !filtro || (fichas[clave(f)] || {}).tienda === filtro), quitables = ver.filter(sePuedeQuitar);
    P.querySelector(".sub").innerHTML = "<span>" + t.d + "</span>" + (tiendas.length > 1 ? '<select id="av_tienda"><option value="">Todas las tiendas</option>' + tiendas.map(x => "<option" + (x === filtro ? " selected" : "") + ">" + esc(x) + "</option>").join("") + "</select>" : "") +
      (quitables.length > 1 ? '<button type="button" class="bt" data-todos="1">✔ Todos vistos</button>' : "");
    const sel = document.getElementById("av_tienda"); if (sel) sel.onchange = () => { filtro = sel.value; pintarPanel(); };
    const a = ver.filter(f => !f.enMarcha), m = ver.filter(f => f.enMarcha);
    document.getElementById("av_lista").innerHTML = (fallos[abierto] ? '<div class="mal">No se han podido cargar todos estos avisos. Vuelve a entrar en la pantalla; si sigue igual, dilo.</div>' : "") +
      (!cargado ? '<div class="vacio">Cargando…</div>' : !ver.length && !fallos[abierto] ? '<div class="vacio">✅ No hay nada pendiente aquí.</div>' : "") +
      a.map(tarjeta).join("") + (m.length ? "<h4>En marcha, sin nada que hacer ahora (" + m.length + ")</h4>" + m.map(tarjeta).join("") : "");
  }
  const sePuedeQuitar = f => !f.candado && Object.values(f.ids).some(l => l.length);
  // pestaña de la ficha donde se resuelve cada cosa (las incidencias y los cambios salen arriba, en cualquier pestaña)
  const pestana = f => f.tab || ({ chat: "tab_chat", urg: "tab_pedido", listas: "tab_avisos_tienda", serv: "tab_montaje", cambios: f.ids.cambios.length ? "" : "tab_documentos" })[abierto] || "";
  const enlace = f => tienda ? "orden_tienda.html?anyo=" + f.anyo + "&orden=" + f.orden + "&ir=" + abierto : "pedidos.html?anyo=" + f.anyo + "&orden=" + f.orden + (pestana(f) ? "&tab=" + pestana(f) : "");
  // los textos de una orden; los seguidos con el mismo título (varios mensajes, archivos o servicios) van bajo un solo título
  function bloques(ts) {
    let ant = "";
    return ts.map(x => {
      const a = x.tit ? { tit: x.tit, tono: x.tono, cuerpo: window.cuerpoAviso(x.t) } : window.leerAviso(x.t, x.tipo), igual = a.tit === ant; ant = a.tit;
      const hora = x.f ? "<time>" + cuando(x.f) + "</time>" : "";
      return '<div class="x' + (igual ? " sigue" : "") + '" style="--t:' + (TONO[a.tono] || TONO.gris) + '">' + (igual ? (hora ? '<div class="avz-t"><span></span>' + hora + "</div>" : "") : '<div class="avz-t"><b>' + esc(a.tit) + "</b>" + hora + "</div>") +
        '<div class="avz-x">' + a.cuerpo + (x.quien || x.pie ? '<div class="pie">' + (x.quien ? "<span>👤 " + esc(x.quien) + "</span>" : "") + (x.pie ? "<span>" + esc(x.pie) + "</span>" : "") + "</div>" : "") + "</div></div>";
    }).join("");
  }
  function tarjeta(f) {
    const o = fichas[clave(f)] || {}, k = clave(f);
    return '<div class="av-f' + (f.enMarcha ? " marcha" : "") + '"><div class="q">' + esc(o.cli || "Sin nombre") + '</div><div class="s"><span class="n">' + (!f.anyo ? "Sin orden" : (tienda ? "Pedido " : "Orden ") + k) + "</span>" + (o.tienda ? "<span>🏬 " + esc(o.tienda) + "</span>" : "") + (o.loc ? "<span>📍 " + esc(o.loc) + "</span>" : "") + (f.equipo ? "<span>👷 " + esc(f.equipo) + "</span>" : "") + "</div>" +
      bloques(f.textos) +
      '<div class="bs">' + (f.ver ? '<a class="bt p" href="devoluciones.html?ver=' + f.ver + '">Abrir en Devoluciones</a></div></div>' : '<a class="bt p" data-abrir="' + k + '" data-tab="' + pestana(f) + '" href="' + enlace(f) + '">' + (abierto === "chat" ? "💬 Leer y contestar" : tienda && abierto === "incid" ? "Aceptar o modificar" : tienda ? "Abrir el pedido" : f.textos.some(x => /^Pedido NUEVO/.test(x.t)) ? "💶 Abrir y poner el importe" : "Abrir la orden") + '</a>' + (f.enlace ? '<a class="bt" href="' + f.enlace + '">' + (f.enlaceT || "💬 Respuestas de clientes") + '</a>' : "") +
      (!tienda && ["chat", "cli", "urg", "incid"].includes(abierto) ? '<a class="bt" data-abrir="' + k + '" data-tab="tab_montadores" href="pedidos.html?anyo=' + f.anyo + "&orden=" + f.orden + '&tab=tab_montadores" data-globo="👷 Para montadores\nElige si este aviso sale en el albarán o en la hoja de carga.">👷 Para montadores</a>' : "") +
      (f.sinAvisar ? '<button type="button" class="bt av" data-avisar="' + k + '">📣 Avisar a la tienda</button>' : "") +
      (sePuedeQuitar(f) ? '<button type="button" class="bt" data-visto="' + k + '">✔ Visto</button>' : f.candado ? '<span style="align-self:center;color:#54454d;font-size:13px" data-globo="🔒 No lo puedes quitar\nSolo el vendedor de este pedido o el administrador de la tienda.">🔒 Lo quita su vendedor o el administrador</span>' : "") + "</div></div>");
  }
  function abrir(id) { abierto = id; filtro = ""; document.getElementById("av_velo").classList.add("ver"); pintar(); document.getElementById("av_lista").scrollTop = 0; }
  function cerrar() { abierto = null; document.getElementById("av_velo").classList.remove("ver"); pintar(); }

  // solo se quita lo que se está viendo (por su identificador): si entra algo nuevo mientras tanto, sigue saliendo
  async function quitar(fs) {
    const j = k => fs.flatMap(f => f.ids[k]), av = j("avisos"), ca = j("cambios"), se = j("serv"), ci = j("citas"), ps = [];
    if (av.length) ps.push(cli.rpc("quitar_avisos", { p_ids: av }));
    if (ca.length) ps.push(cli.from("avisos_cambios_tienda").update({ visto: true, visto_at: new Date().toISOString(), visto_por: yo }).in("id", ca));
    if (se.length) ps.push(cli.from("servicios_orden").update({ revisado: true }).in("id", se));
    ci.forEach(id => ps.push(cli.rpc("marcar_respuesta_vista", { p_id: id })));
    const mal = (await Promise.all(ps)).find(r => r.error);
    if (mal) alert("No se ha podido quitar: " + mal.error.message);
    await cargar();
  }

  // manda a la tienda el aviso y el mensaje del chat (la misma función que la ficha → 🔔 Avisos tienda) y quita este aviso
  async function avisarTienda(f, b) {
    const o = fichas[clave(f)] || {}, nom = o.tienda || "la tienda", antes = b.textContent;
    b.disabled = true; b.textContent = "Un momento…";
    const fin = () => { b.disabled = false; b.textContent = antes; };
    // se mira otra vez: otra persona puede haberla avisado hace un momento, y le llegaría dos veces
    const { data: d, error: e1 } = await cli.from("ordenes").select("tienda_id, tienda_avisada_completa_en, estado").eq("anyo", f.anyo).eq("orden", f.orden).maybeSingle();
    if (e1 || !d) { fin(); return alert("No se ha podido avisar: " + (e1 ? e1.message : "no encuentro la orden")); }
    if (d.tienda_avisada_completa_en) { alert("A " + nom + " ya se le ha avisado el " + cuando(d.tienda_avisada_completa_en) + ". Se quita de la lista."); return quitar([f]); }
    if (d.estado !== "recepcionado_total") { fin(); return alert("Esta orden ya no está completa (ha cambiado después del aviso). Ábrela y compruébalo antes de avisar a la tienda."); }
    // sin usuario en la web, la tienda no vería el aviso
    const { data: us, error: e2 } = await cli.from("dependientes").select("id").eq("tienda_id", d.tienda_id).not("user_id", "is", null).is("baja_at", null).limit(1);
    if (!e2 && !(us || []).length) { fin(); return alert(nom + " no tiene ningún usuario en la web: no vería el aviso.\n\nLlámala o escríbele y después pulsa «✔ Visto»."); }
    if (!confirm("¿Avisar a " + nom + " de que la orden " + clave(f) + (o.cli ? " (" + o.cli + ")" : "") + " está completa?\n\nLe llega un aviso y un mensaje en el chat del pedido.")) return fin();
    b.textContent = "Avisando…";
    const { error } = await cli.rpc("avisar_tienda_orden_completa", { p_anyo: f.anyo, p_orden: f.orden });
    if (error) { fin(); return alert("No se ha podido avisar: " + error.message); }
    await cargar();
  }

  function montar() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    const sl = document.createElement("style"); sl.id = "lado_avisos"; sl.textContent = CSS_LADO; document.head.appendChild(sl);
    const v = document.createElement("div"); v.id = "av_velo";
    v.innerHTML = '<div id="av_panel" role="dialog" aria-label="Avisos"><div class="cab"><strong>🔔 Avisos</strong><button type="button" class="bt" data-cerrar="1">✕ Cerrar</button></div><div class="tipos"></div><div class="sub"></div><div id="av_lista"></div></div>';
    document.body.appendChild(v);
    const fila = document.getElementById("avisos_oficina");
    if (fila) fila.addEventListener("click", e => { const b = e.target.closest("[data-tipo]"); if (b) abrir(b.dataset.tipo); });
    else {
      const b = document.createElement("button"); b.type = "button"; b.id = "av_campana"; b.className = "secondary"; b.innerHTML = "🔔 Avisos<b></b>";
      // abre el primer tipo que tenga algo
      b.onclick = () => abrir((TIPOS.find(t => pendientes(t.id).length) || TIPOS[tienda ? 1 : 0]).id);
      const vol = document.getElementById("btn_volver_comun"), barra = ["#toolbar", "#topbar", "header", "#menubar", ".top", "#barra"].map(s => document.querySelector(s)).find(Boolean);
      const antes = barra && barra.querySelector("button, a");
      if (vol) vol.after(b); else if (antes) /Volver/.test(antes.textContent) ? antes.after(b) : antes.before(b); else { b.classList.add("suelta"); document.body.appendChild(b); }
    }
    v.addEventListener("click", async e => {
      if (e.target === v || e.target.closest("[data-cerrar]")) return cerrar();
      const t = e.target.closest("[data-tipo]"); if (t) { abierto = t.dataset.tipo; filtro = ""; pintar(); document.getElementById("av_lista").scrollTop = 0; return; }
      const a = e.target.closest("[data-abrir]");
      if (a && typeof window.irAOrden === "function" && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); const [y, n] = a.dataset.abrir.split("/").map(Number); window.irAOrden(y, n, a.dataset.tab);
        if (innerWidth < ANCHO || !document.body.classList.contains("con-lado")) cerrar();   // no caben las dos: solo la orden
        return; }
      const av = e.target.closest("[data-avisar]");
      if (av) { const f = (listas[abierto] || []).find(x => clave(x) === av.dataset.avisar); if (f) await avisarTienda(f, av); return; }
      const vi = e.target.closest("[data-visto]"), todos = e.target.closest("[data-todos]"); if (!vi && !todos) return;
      const ver = (listas[abierto] || []).filter(f => sePuedeQuitar(f) && (vi ? clave(f) === vi.dataset.visto : !filtro || (fichas[clave(f)] || {}).tienda === filtro));
      if (!ver.length) return;
      const sin = ver.filter(f => f.sinAvisar).length;
      // pedidos nuevos de la tienda que siguen sin importe (SQL 230)
      let nImp = 0;
      if (!tienda) for (const f of ver.filter(f => f.textos.some(x => /^Pedido NUEVO/.test(x.t))).slice(0, 40)) {
        const { data: l4, error: e4 } = await cli.from("linorden").select("importe_cobrar, recargo_24_48, cargo_24_48").eq("anyo", f.anyo).eq("orden", f.orden).eq("tipolinea", 4);
        if (!e4 && !l4.some(l => Number(l.importe_cobrar) && !l.recargo_24_48 && !l.cargo_24_48)) nImp++;
      }
      const ojo = (!nImp ? "" : vi ? "⚠ Este pedido todavía no tiene importe. Si lo quitas ahora, tendrás que acordarte de ponerlo.\n\n" : "⚠ " + nImp + (nImp === 1 ? " de estos pedidos todavía no tiene importe.\n\n" : " de estos pedidos todavía no tienen importe.\n\n")) + (!sin ? "" : vi ? "⚠ No consta que se haya avisado a la tienda. «Visto» no le manda nada.\n\nSi pulsas Aceptar, se quita sin avisarla.\n\n" : "⚠ En " + sin + " de estas órdenes no consta que se haya avisado a la tienda. «Visto» no les manda nada.\n\n");
      if (!confirm(ojo + (vi ? "¿Marcar como visto? Este aviso dejará de salir para toda la " + (tienda ? "tienda." : "oficina.") : "¿Marcar como vistos los avisos de " + ver.length + (tienda ? " pedidos" : " órdenes") + (filtro ? " de " + filtro : "") + "? Dejarán de salir para toda la " + (tienda ? "tienda." : "oficina.")))) return;
      const b = vi || todos; b.disabled = true; b.textContent = "Guardando…"; await quitar(ver);
      const al = document.querySelector("#lado iframe");   // la orden de al lado también enseña el aviso
      [window, al && al.contentWindow].forEach(w => { try { if (w && typeof w.alQuitarAvisos === "function") w.alQuitarAvisos(ver); } catch (e) {} });
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && abierto && !document.getElementById("doc_izq")) { e.stopImmediatePropagation(); cerrar(); } }, true);
  }

  async function iniciar() {
    try { cli = client; } catch (e) { return; }   // el cliente de Supabase de la página
    if (!cli || !cli.auth) return;
    const { data } = await cli.auth.getSession(), u = data && data.session && data.session.user; if (!u) return;
    const { data: st } = await cli.from("staff").select("user_id, solo_montajes, solo_deca").eq("user_id", u.id).maybeSingle();
    if (st && (st.solo_montajes || st.solo_deca)) return;   // montadores y DeCA no tienen bandeja
    if (!st) {
      const { data: dep } = await cli.from("dependientes").select("id, es_admin_tienda").eq("user_id", u.id).maybeSingle();
      if (!dep) return;
      tienda = true; TIPOS = TIPOS_TIENDA; soyAdmin = !!dep.es_admin_tienda; miDep = dep.id;
    }
    yo = u.id; montar(); pintar();
    window.refrescarAvisos = () => cargar().catch(e => console.warn("avisos:", e.message));
    let ultima = Date.now(), c = null; try { c = JSON.parse(sessionStorage.getItem(COPIA) || "null"); } catch (e) {}
    if (c && c.yo === yo && Date.now() - c.t < 600000) { listas = c.L; fichas = c.fichas; cargado = true; ultima = c.t; pintar(); } else c = null;
    if (!c || Date.now() - c.t > 45000) { ultima = Date.now(); setTimeout(() => window.refrescarAvisos(), document.getElementById("avisos_oficina") ? 0 : 1200); }   // primero, lo de la pantalla
    const toca = () => { if (!document.hidden && Date.now() - ultima >= CADA - 1000) { ultima = Date.now(); window.refrescarAvisos(); } };
    setInterval(toca, CADA); document.addEventListener("visibilitychange", toca);
  }
  window.refrescarAvisos = () => {};
  if (document.readyState === "complete") iniciar(); else window.addEventListener("load", iniciar);
})();
