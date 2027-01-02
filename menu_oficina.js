/* ALMMA · menú único de la oficina (25-12-2026, petición de Arturo: «ordenar todo, páginas y botones, como la Agenda sencilla»).
   Se carga en el <head> de todas las pantallas que usa la oficina, DESPUÉS de volver.js:  <script src="menu_oficina.js?v=4" defer></script>
   - Pone arriba el mismo menú en todas: 7 apartados, las pantallas del apartado en el que se está y un título claro.
   - Quita de la vista los menús que tenía cada pantalla (la barra oscura y los botones que solo llevaban a otra pantalla).
     No los borra: si este fichero no carga, la pantalla se queda como estaba antes.
   - Solo para la oficina. Tiendas, montadores (solo_montajes) y DeCA (solo_deca) siguen viendo lo suyo.
   - ALMMA_MENU es la ÚNICA lista de pantallas: Inicio pinta sus botones con ella. Pantalla nueva → añadirla aquí.
   Quien protege los datos es la base de datos (RLS); aquí solo se decide qué se enseña. */
(function () {
  // p: pantalla · t: nombre · corto: nombre en la barra · d: para qué · q: título de la pantalla · s: frase de debajo · si: permiso · mas: se usa menos
  const MENU = [
    { id: "pedidos", ico: "📋", t: "Pedidos", c: "#1f3f6b", d: "Buscar, crear y seguir cada orden", ps: [
      { p: "pedidos.html", ico: "📋", t: "Órdenes", d: "Buscar, crear y cambiar pedidos", q: "¿Qué orden buscas?", s: "Escribe el cliente o el número y pulsa Buscar. Pincha una fila para abrirla." },
      { p: "incidencias.html", ico: "⚠️", t: "Incidencias", d: "Por arreglar y problemas apuntados", q: "¿Qué queda por arreglar?", s: "Las órdenes para volver a casa del cliente y los problemas que se han apuntado." },
      { p: "revisar_ordenes.html", ico: "🧹", t: "Revisar órdenes antiguas", d: "Órdenes sin cerrar de hace meses o años", q: "¿Qué órdenes antiguas siguen abiertas?", s: "Ábrelas y ciérralas si ya no hacen falta.", mas: 1 },
    ] },
    { id: "almacen", ico: "📦", t: "Almacén", c: "#1f3f6b", d: "Lo que llega, lo que falta y lo que se devuelve", ps: [
      { p: "entrada_albaranes.html", ico: "📄", t: "Entrada por albarán", d: "Subir el albarán y registrar lo que llega", q: "¿Qué albarán ha llegado?", s: "Sube la foto o el PDF y di a qué orden va." },
      { p: "recepcion.html", ico: "📦", t: "Consulta almacén", d: "Ver lo recibido y dar entrada a mano", q: "¿Qué hay en el almacén?", s: "Busca un pedido, mira las entradas o da de alta mercancía a mano." },
      { p: "punteo.html", ico: "✅", t: "Punteo", d: "Repasar lo que falta por llegar", q: "¿Qué falta por llegar?", s: "Una fila por artículo. Pincha una para abrir su orden." },
      { p: "devoluciones.html", ico: "↩️", t: "Devoluciones", d: "Mercancía que vuelve a la fábrica", q: "¿Qué hay para devolver?", s: "Mercancía que se devuelve a la fábrica: cuánto lleva aquí, quién se la lleva y su albarán." },
      { p: "stock.html", ico: "🏬", t: "Stock de las tiendas", d: "Lo que tiene cada tienda a la venta", q: "¿Qué tiene cada tienda?", s: "Unidades, entradas, salidas y avisos de que queda poco.", mas: 1 },
    ] },
    { id: "montajes", ico: "🚚", t: "Montajes", c: "#1f3f6b", d: "Poner día, avisar al cliente y salir a montar", ps: [
      { p: "agenda.html", ico: "📒", t: "Agenda", d: "Poner día, avisar al cliente y confirmar" },
      { p: "rutas.html", ico: "🗺️", t: "Rutas", d: "Montajes de la semana y hoja de ruta", q: "¿Quién va a cada montaje?", s: "La semana día a día, con sus montadores y su hoja de ruta." },
      { p: "mi-dia.html", ico: "📱", t: "Mi día", d: "Mis montajes de hoy", si: "es_montador" },
      { p: "planificar.html", ico: "📍", t: "Mapa y rutas", d: "Repartir muchas órdenes por zonas", q: "¿Cómo repartimos las zonas?", s: "Para repartir muchas órdenes de una vez. Para el día a día, usa la Agenda.", mas: 1 },
      { p: "galeria.html", ico: "📷", t: "Galería de fotos", d: "Fotos de los montajes", q: "¿Qué fotos buscas?", s: "Por orden, cliente, tienda o fecha.", mas: 1 },
      { p: "instrucciones.html", ico: "📘", t: "Buzón de instrucciones", d: "Cómo se monta cada mueble", q: "¿Cómo se monta?", s: "Instrucciones por fabricante y modelo.", mas: 1 },
      { p: "deca.html", ico: "🛠️", t: "DeCA", d: "Documento de transporte con QR", q: "Documento de transporte (DeCA)", s: "Sube el PDF de rutas y genera el documento con su QR.", mas: 1 },
    ] },
    { id: "clientes", ico: "💬", t: "Clientes y tiendas", c: "#1f3f6b", d: "Respuestas, llamadas, opiniones y correos", ps: [
      { p: "agenda.html?respuestas=1", ico: "💬", t: "Respuestas de clientes", d: "Lo que contestan al WhatsApp de la cita" },
      { p: "contactos.html", ico: "📞", t: "Contacto con clientes", d: "Con quién se ha hablado y qué dijo", q: "¿Con quién hemos hablado?", s: "Llamadas, WhatsApp y respuestas de cada cliente." },
      { p: "valoraciones.html", ico: "⭐", t: "Valoraciones", d: "Preguntar al cliente cómo ha ido", q: "¿Cómo ha ido el montaje?", s: "Pregunta a los clientes y mira lo que contestan." },
      { p: "correos.html", ico: "✉️", t: "Correos a las tiendas", d: "Un correo a una o varias tiendas", q: "¿Qué quieres decir a las tiendas?", s: "Un correo para cada tienda, con sus archivos." },
    ] },
    { id: "dinero", ico: "🧾", t: "Facturación", c: "#1f3f6b", d: "Facturas, tarifas y cuentas", ps: [
      { p: "facturas.html", ico: "🧾", t: "Facturas", d: "Pendientes, borradores y emitidas", q: "¿Qué hay que facturar?", s: "Marca lo pendiente y crea la factura, o busca una ya emitida." },
      { p: "tarifas.html", ico: "💶", t: "Tarifas", d: "Precios y tarifa de cada tienda", q: "¿Cuánto cobramos?", s: "Precios de cada tarifa, cuál tiene cada tienda y enviárselas." },
      { p: "contabilidad.html", ico: "📒", t: "Contabilidad", d: "Ingresos, gastos, cobros e IVA", q: "¿Cómo van las cuentas?", s: "Ingresos, gastos, cobros, pendientes e impuestos.", si: "finanzas" },
      { p: "direccion.html", ico: "📊", t: "Panel de dirección", d: "El mes de un vistazo", q: "¿Cómo va el mes?", s: "Facturación, montajes, cobros e incidencias.", si: "finanzas" },
      { p: "equipos_produccion.html", ico: "👷", t: "Producción por equipo", d: "Lo que hace y genera cada equipo", q: "¿Qué ha hecho cada equipo?", s: "Montajes, importe y servicios entre dos fechas.", si: "finanzas", mas: 1 },
      { p: "negocio.html", ico: "📈", t: "Análisis de negocio", d: "Demanda y rentabilidad", q: "¿Qué nos da dinero?", s: "Demanda, rentabilidad por tienda y almacenaje.", si: "finanzas", mas: 1 },
      { p: "presupuesto_cocina.html", ico: "🍳", t: "Presupuesto de cocina", d: "Calcular el montaje de una cocina", q: "¿Cuánto cuesta montar esta cocina?", s: "Pon las medidas y sale el precio.", mas: 1 },
    ] },
    { id: "especiales", ico: "🧰", t: "Peticiones especiales", corto: "Especiales", c: "#1f3f6b", d: "Arreglos raros que se hacen muy de vez en cuando", ps: [
      { p: "especiales.html", ico: "🔀", t: "Pasar líneas a otra orden", d: "De una orden a otra, aunque tenga otra referencia", q: "¿Qué línea hay que cambiar de orden?", s: "Elige la orden donde está, marca las líneas y di a qué orden van." },
      { p: "clientes_ordenes.html", ico: "👥", t: "Clientes con varias órdenes", d: "Quién tiene más de una orden abierta", q: "¿Qué clientes tienen más de una orden?", s: "Para no ir dos veces a la misma casa. Pincha un número para abrir su orden." },
    ] },
    { id: "ajustes", ico: "⚙️", t: "Ajustes y ayuda", c: "#1f3f6b", d: "Personal, catálogos, cuentas y guías", ps: [
      { p: "ayuda.html", ico: "❓", t: "Ayuda", d: "Guías paso a paso" },
      { p: "ausencias.html", ico: "🏖", t: "Ausencias y vacaciones", d: "Días libres, bajas y festivos", q: "¿Quién falta y cuándo?", s: "Vacaciones, ausencias, bajas y festivos." },
      { p: "sistema.html", ico: "⚙️", t: "Sistema", d: "Tiendas, fabricantes, montadores…", q: "¿Qué ficha quieres cambiar?", s: "Tiendas, fabricantes, vendedores, montadores y artículos." },
      { p: "admin.html", ico: "🔐", t: "Administración", d: "Cuentas y permisos", q: "Cuentas y permisos", s: "Usuarios, camiones, festivos y control del sistema.", si: "es_admin" },
      { p: "flujos.html", ico: "🗺", t: "Diagramas de flujo", d: "Cómo funciona todo, dibujado", mas: 1 },
      { p: "perfil.html", ico: "👤", t: "Mi perfil", d: "Mi nombre, teléfono y contraseña", q: "Mi perfil", s: "Tu nombre, teléfono, contraseña y email.", mas: 1 },
    ] },
  ];
  const puede = (x, st) => !x.si || !!st[x.si];
  window.ALMMA_MENU = st => MENU.map(g => ({ ...g, ps: g.ps.filter(x => puede(x, st)) })).filter(g => g.ps.length);

  if (window.top !== window) return;   // dentro de otra pantalla (la ficha en la Agenda) no hace falta menú

  // Filtros que se dejan a la vista (en este orden); los demás se guardan en «Más filtros»
  const FILTROS = {
    "pedidos.html": ["filtro_cliente", "filtro_pedido", "filtro_tienda", "filtro_estado"],
    "incidencias.html": ["f_cliente", "f_tienda", "f_estado"],
  };
  const pagina = (location.pathname.split("/").pop() || "inicio.html").replace(/^([^.]+)$/, "$1.html");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const CSS = `
#mn{font:16px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#2c1721;text-align:left;display:contents}
/* la fila oscura se queda fija al bajar (30-12-2026, petición de Arturo); el título y las pestañas sí se van. Por encima de la pantalla y por debajo de sus ventanas (30 o más) */
#mn>.b{position:sticky;top:0;z-index:25} #mn>div{flex:none} #mn.ab>.b{z-index:3000}
html{scroll-padding-top:calc(var(--mn-alto,0px) + 8px)} body.mn-si .leaflet-container{isolation:isolate}
#mn *{box-sizing:border-box}
#mn .b{display:flex;align-items:center;gap:6px;background:repeating-linear-gradient(90deg,#dcc8a6 0 9px,transparent 9px 16px) 0 calc(100% - 3px)/100% 2px no-repeat,#1f3f6b;padding:7px 16px 10px;flex-wrap:wrap}
#mn .b button,#mn .b a{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:6px 13px;margin:0;border:0;border-radius:10px;background:transparent;color:#fff;font:600 16px/1.2 inherit;font-family:inherit;text-decoration:none;cursor:pointer;box-shadow:none;width:auto;white-space:nowrap}
#mn .b button:hover,#mn .b a:hover{background:#ffffff22;color:#fff}
#mn .b .marca{padding:4px 12px 4px 2px} #mn .b .marca img{display:block;height:30px;width:auto}
#mn .b .aqui{background:#dcc8a6;color:#2c1721} #mn .b .aqui:hover{background:#ead9bb;color:#2c1721}
#mn .b .abre{background:#fff;color:#2c1721} #mn .b .abre:hover{background:#fff;color:#2c1721}
#mn .b i{flex:1} #mn #btn_volver_comun,#mn #av_campana,#mn .salir{border:1px solid #ffffff80!important;background:transparent!important;color:#fff!important}
#mn .b .ham{display:none}
#mn :focus-visible{outline:3px solid #4db8ea;outline-offset:2px}
#mn .caja{position:fixed;z-index:3001;left:16px;top:calc(var(--mn-alto,56px) + 2px);width:min(720px,calc(100vw - 32px));background:#fff;border:2px solid #1f3f6b;border-radius:16px;padding:12px;box-shadow:0 18px 40px #0005;max-height:calc(100vh - 90px);overflow-y:auto}
#mn .caja h3{margin:4px 8px 8px;font-size:15px;color:#65565d;font-weight:600;letter-spacing:0}
#mn .caja .l{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:4px}
#mn .caja a{display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;color:#2c1721;text-decoration:none} #mn .caja a:hover{background:#f3ebdc}
#mn .caja a.aqui{background:#dcc8a6} #mn .caja a em{font-style:normal;font-size:24px;width:32px;text-align:center;flex:none} #mn .caja a b{display:block;font-size:17px} #mn .caja a span span{display:block;font-size:14px;color:#65565d}
#mn .t{background:#f8f3e4;padding:12px 20px 0} #mn .t h1{font:400 29px/1.15 Georgia,"Times New Roman",serif;margin:0;color:#2c1721;letter-spacing:0} #mn .t p{margin:2px 0 0;font-size:16px;color:#4a3a42}
#mn .h{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;background:#f8f3e4;padding:10px 20px 0;border-bottom:2px solid #1f3f6b}
#mn .h a{flex:none;padding:8px 14px;border:2px solid transparent;border-bottom:0;border-radius:12px 12px 0 0;color:#2c1721;font-weight:600;font-size:15.5px;text-decoration:none} #mn .h a:hover{background:#ead9bb}
#mn .h a.aqui{background:#1f3f6b;color:#dcc8a6}
.mn-fuera{display:none!important}
.mn-mas{border:2px dashed #8d7d85!important;background:transparent!important;color:#2c1721!important;box-shadow:none!important}
body.mn-si{background-color:#fbf7ee}
body.mn-si .barra{border:2px solid #d9cdb9;border-radius:14px}
body.mn-si .barra label{text-transform:none;letter-spacing:0;font-size:14px;color:#4a3a42}
body.mn-si .barra input:not([type=checkbox]):not([type=radio]),body.mn-si .barra select{min-height:44px;font-size:16px;border:2px solid #8d7d85}
body.mn-si .barra>button{min-height:44px;font-size:16px;padding:8px 18px;border-radius:12px}
body.mn-si .pestanas,body.mn-si .cat-tabs,body.mn-si .tabs:not(#panel_detalle .tabs):not(#mn *){background:transparent!important;box-shadow:none;border-bottom:0!important}
body.mn-si .pestanas button,body.mn-si .cat-tab,body.mn-si .tab-origen,body.mn-si .tabs:not(#panel_detalle .tabs):not(header *) button{font-size:16px;min-height:44px;padding:8px 18px;border:2px solid #1f3f6b;border-radius:12px;color:#2c1721;background:#fff;text-transform:none}
body.mn-si .pestanas button.activa,body.mn-si .cat-tab.activa,body.mn-si .tab-origen.activa,body.mn-si .tabs:not(#panel_detalle .tabs):not(header *) button.on,body.mn-si .tabs:not(#panel_detalle .tabs):not(header *) button.activa{background:#1f3f6b;border-color:#1f3f6b;color:#dcc8a6;box-shadow:none}
body.mn-si #toolbar{background:transparent;border-bottom:0;box-shadow:none}
body.mn-si #toolbar button{color:#2c1721;background:#fff;border:1px solid #8d7d85}
@media(max-width:1700px){#mn .b{gap:3px} #mn .b button,#mn .b a{padding:6px 10px} #mn .b .gr em{display:none}}
@media(max-width:1300px){#mn .b{padding:7px 10px 10px;gap:1px} #mn .b button,#mn .b a{font-size:15px;padding:6px 7px}}
#mn .b .gr em{font-style:normal}
@media(max-width:920px){
  #mn .b{flex-wrap:nowrap;padding:6px 10px 10px} #mn .b .gr{display:none} #mn .b .ham{display:inline-flex;background:#dcc8a6!important;color:#2c1721!important} #mn .marca,#mn .salir{display:none!important}
  #mn .caja{position:fixed;left:8px;right:8px;width:auto} #mn .t{padding:10px 12px 0} #mn .t h1{font-size:22px} #mn .h{padding:8px 12px 0}
  body.mn-si .barra>button{flex:1 1 auto}
}
@media print{#mn{display:none!important}}`;

  const enlace = (x, aqui) => `<a href="${x.p}"${x === aqui ? ' class="aqui" aria-current="page"' : ""}><em>${x.ico}</em><span><b>${esc(x.t)}</b><span>${esc(x.d)}</span></span></a>`;

  function quitarLoViejo(cual) {
    const va = /^\s*(?:window\.)?location(?:\.href)?\s*=\s*'[^']+\.html[^']*'\s*;?\s*$/, fuera = e => e.classList.add("mn-fuera");
    document.querySelectorAll("#menubar").forEach(fuera);
    // en las barras de arriba, lo que solo lleva a otra pantalla (ya está en el menú) y el «Salir»
    document.querySelectorAll("#toolbar, body>.top, body>header").forEach(b => {
      b.querySelectorAll("button, a").forEach(e => {
        const o = e.getAttribute("onclick") || "", h = e.getAttribute("href") || "";
        if (e.id !== "btn_volver_comun" && (va.test(o) || /^(logout|volver)\(/.test(o) || (/^[\w-]+\.html/.test(h) && !e.target))) fuera(e);
      });
      if (cual && cual.q) b.querySelectorAll("h1, :scope>b, .marca, .titulo").forEach(fuera);   // el título ya sale arriba
      if (cual) b.querySelectorAll("#quien").forEach(fuera);
      const queda = [...b.querySelectorAll("button, a, input, select, label")].some(e => !e.closest(".mn-fuera") && !["btn_volver_comun", "av_campana"].includes(e.id));
      if (!queda) fuera(b);
    });
    if (cual && cual.q) document.querySelectorAll("main>h1:first-child").forEach(fuera);
  }

  function recogerFiltros() {
    const ver = FILTROS[pagina], barra = document.querySelector(".barra"); if (!ver || !barra) return;
    const campo = id => { const e = document.getElementById(id); return e && e.closest(".campo-mini"); };
    [...ver].reverse().forEach(id => { const c = campo(id); if (c) barra.prepend(c); });
    const resto = [...barra.querySelectorAll(".campo-mini")].filter(c => !ver.some(id => campo(id) === c)); if (!resto.length) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "secondary mn-mas";
    // los botones, justo detrás de lo que se ve; debajo, el resto de filtros
    const corte = document.createElement("div"); corte.style.cssText = "flex-basis:100%;height:0"; barra.append(b, corte, ...resto);
    const valor = c => { const e = c.querySelector("input, select"); return e.type === "checkbox" ? String(e.checked) : e.value; };
    let abierto = false, base = null;
    const usados = () => base ? resto.filter((c, i) => valor(c) !== base[i] && valor(c) !== "" && valor(c) !== "false").length : 0;
    const pinta = () => { const n = usados(); [...resto, corte].forEach(c => c.classList.toggle("mn-fuera", !abierto)); b.textContent = (abierto ? "Menos filtros" : "Más filtros") + (n ? " (" + n + " en uso)" : ""); b.setAttribute("aria-expanded", abierto); };
    b.onclick = () => { abierto = !abierto; pinta(); };
    // lo que la pantalla trae puesto de salida (el año) no cuenta como «en uso»
    const deSalida = c => { const e = c.querySelector("input, select"), b = window.Filtros && Filtros.base[e.id]; return b === undefined ? valor(c) : e.type === "checkbox" ? String(b === "1") : b; };   // filtros.js: los recordados sí cuentan
    const mirar = () => { base = resto.map((c, i) => window.Filtros && Filtros.base[c.querySelector("input, select").id] !== undefined ? deSalida(c) : base ? base[i] : valor(c)); pinta(); };
    setTimeout(mirar, 800); document.addEventListener("almma-filtros", mirar);
    barra.addEventListener("change", () => setTimeout(pinta, 0)); barra.addEventListener("click", () => setTimeout(pinta, 0));
    pinta();
  }

  function pintar(st) {
    if (document.getElementById("mn")) return;
    const menu = window.ALMMA_MENU(st), entera = pagina + location.search;
    let g = null, cual = null;
    menu.forEach(x => x.ps.forEach(y => { if (y.p === entera || (y.p === pagina && !(cual && cual.p === entera))) { g = x; cual = y; } }));
    const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    const n = document.createElement("nav"); n.id = "mn"; n.setAttribute("aria-label", "Menú de ALMMA");
    n.innerHTML = '<div class="b"><button type="button" class="ham" data-g="*" aria-expanded="false">☰ Menú</button><a class="marca" href="inicio.html" title="Ir a Inicio"><img src="logo_barra.svg?v=2" alt="ALMMA"></a>' +
      menu.map(x => `<button type="button" class="gr${x === g ? " aqui" : ""}" data-g="${x.id}" aria-expanded="false"><em>${x.ico}</em>${esc(x.corto || x.t)}</button>`).join("") +
      '<i></i>' + '<button type="button" class="bus" title="Órdenes, clientes, teléfonos, facturas y pantallas (Ctrl+K)">🔍 Buscar</button>' + '<button type="button" class="salir">Salir</button></div><div class="caja" hidden></div>' +
      (cual && cual.q ? `<div class="t"><h1>${esc(cual.q)}</h1><p>${esc(cual.s)}</p></div>` : "") +
      (g ? '<div class="h">' + g.ps.map(x => `<a href="${x.p}"${x === cual ? ' class="aqui" aria-current="page"' : ""}>${esc(x.t)}</a>`).join("") + '</div>' : "");
    quitarLoViejo(cual);
    document.body.prepend(n); document.body.classList.add("mn-si");
    const aq = n.querySelector(".h .aqui"); if (aq) aq.parentNode.scrollLeft = aq.offsetLeft - 20;   // en el móvil, que se vea la pestaña en la que estás

    // «Volver» y «Avisos» (volver.js y avisos_oficina.js) se pasan a la barra; Avisos puede llegar más tarde
    const barra = n.querySelector(".b"), hueco = barra.querySelector("i");
    const traer = () => ["btn_volver_comun", "av_campana"].forEach(id => { const e = document.getElementById(id); if (e && e.parentNode !== barra) { e.classList.remove("suelta"); hueco.after(e); } });
    if (pagina !== "inicio.html" && !document.getElementById("btn_volver_comun")) {
      const v = document.createElement("button"); v.type = "button"; v.id = "btn_volver_comun"; v.textContent = "← Volver";
      v.onclick = () => window.almmaVolverAtras ? window.almmaVolverAtras() : history.back(); hueco.after(v);
    }
    traer();
    new ResizeObserver(() => document.documentElement.style.setProperty("--mn-alto", barra.offsetHeight + "px")).observe(barra);
    const franja = document.getElementById("franja_volver"); if (franja) franja.classList.add("mn-fuera");
    const ojo = new MutationObserver(() => { if (document.getElementById("av_campana")) { traer(); ojo.disconnect(); } });
    ojo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => ojo.disconnect(), 20000);

    // 🔍 buscador único (buscador.js): se descarga la primera vez que se usa. También con Ctrl+K
    let pidiendo = null;
    const buscar = async () => {
      if (!window.ALMMA_BUSCAR) try {
        await (pidiendo ||= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = "buscador.js?v=7"; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }));
      } catch (e) { pidiendo = null; location.href = "inicio.html?buscar=1"; return; }
      cerrar(); window.ALMMA_BUSCAR(client, st);
    };
    n.querySelector(".bus").onclick = buscar;
    document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); buscar(); } });

    const caja = n.querySelector(".caja"); let abierto = null;
    const cerrar = () => { abierto = null; caja.hidden = true; n.classList.remove("ab"); n.querySelectorAll("[data-g]").forEach(b => { b.classList.remove("abre"); b.setAttribute("aria-expanded", "false"); }); };
    n.addEventListener("click", e => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const id = b.dataset.g; if (abierto === id) return cerrar();
      cerrar(); abierto = id; b.classList.add("abre"); b.setAttribute("aria-expanded", "true");
      caja.innerHTML = (id === "*" ? '<div class="l"><a href="inicio.html"><em>🏠</em><span><b>Inicio</b><span>Todo, y el buscador</span></span></a></div>' : "") +
        menu.filter(x => id === "*" || x.id === id).map(x => `<h3>${id === "*" ? x.ico + " " + esc(x.t) + " · " : ""}${esc(x.d)}</h3><div class="l">${x.ps.map(y => enlace(y, cual)).join("")}</div>`).join("") +
        (id === "*" ? '<div class="l"><a href="#" class="salir"><em>🚪</em><span><b>Salir</b><span>Cerrar la sesión</span></span></a></div>' : "");
      caja.hidden = false; n.classList.add("ab"); caja.scrollTop = 0;
      caja.style.left = id === "*" ? "" : Math.max(8, Math.min(b.offsetLeft, barra.offsetWidth - caja.offsetWidth - 16)) + "px";
    });
    n.addEventListener("click", async e => {
      if (!e.target.closest(".salir")) return; e.preventDefault();
      if (typeof window.logout === "function") return window.logout();
      await client.auth.signOut(); location.href = "login.html";
    });
    document.addEventListener("click", e => { if (abierto && !n.contains(e.target)) cerrar(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && abierto) { cerrar(); } });
    recogerFiltros();
    // al poner el ratón encima de una pantalla, se va bajando: al pulsar ya está aquí
    const vistas = new Set([pagina]);
    document.addEventListener("pointerover", e => { const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.origin !== location.origin || !/\.html$/.test(a.pathname)) return;
      const p = a.pathname.split("/").pop(); if (vistas.has(p)) return; vistas.add(p); fetch(p, { priority: "low" }).then(r => r.text()).catch(() => vistas.delete(p)); }, { passive: true });
    // la orden al lado, en media pantalla (lado.js)
    { const l = document.createElement("script"); l.src = "lado.js?v=7"; document.head.appendChild(l); }
  }

  async function iniciar() {
    let cli; try { cli = client; } catch (e) { return; }   // el cliente de Supabase de la página
    try {
      const { data } = await cli.auth.getSession(), u = data && data.session && data.session.user; if (!u) return;
      // los permisos se guardan en la pestaña para que el menú salga al momento; se comprueba siempre de quién son
      const K = "almma_menu_v1"; let st = null;
      try { const g = JSON.parse(sessionStorage.getItem(K) || "null"); if (g && g.uid === u.id && Date.now() - g.a < 600000) st = g.st; } catch (e) {}
      if (!st) {
        const { data: r, error } = await cli.from("staff").select("es_admin, es_montador, solo_deca, solo_montajes, acceso_finanzas").eq("user_id", u.id).maybeSingle();
        if (error || !r || r.solo_deca || r.solo_montajes) return;
        st = { es_admin: !!r.es_admin, es_montador: !!r.es_montador, finanzas: !!r.acceso_finanzas };
        try { sessionStorage.setItem(K, JSON.stringify({ uid: u.id, a: Date.now(), st })); } catch (e) {}
      }
      pintar(st);
    } catch (e) { console.warn("menú:", e.message); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
