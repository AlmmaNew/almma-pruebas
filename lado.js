/* ALMMA · la orden al lado (30-12-2026, petición de Arturo: «media pantalla en todos los vínculos, para moverse menos por la web»).
   Al pinchar una orden en cualquier pantalla de la oficina, su ficha (pedidos.html) se abre en la mitad derecha y la pantalla sigue viva a la izquierda.
   - Lo carga menu_oficina.js, así que solo lo tiene la oficina. También en Órdenes, al pinchar una fila (con menos de 800 px, ahí la ficha sale como siempre). La Agenda sencilla usa el suyo (verFicha).
   - Vale para cualquier enlace o window.open a pedidos.html?anyo=..&orden=..; desde código: irAOrden(anyo, orden, pestaña).
   - Con Ctrl, Mayús o el botón central, pestaña aparte. Con menos de 800 px de ancho (móvil) la ficha ocupa toda la pantalla, pero encima: NUNCA se sale de
     la pantalla en la que se está (Arturo, 30-12-2026). Ahí, la flecha de atrás del móvil la cierra.
   - La ficha se queda cargada al cerrar: la segunda orden sale casi al momento.
   - Al cerrar, si se ha tocado algo en la orden, se vuelve a leer la lista de la izquierda (RECARGA). Pantalla nueva con lista de órdenes → añadirla ahí. */
(function () {
  const pagina = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  if (window.top !== window || window.almmaLado) return;
  const RECARGA = { pedidos: "recargarLista", clientes_ordenes: "cargar", devoluciones: "cargar", incidencias: "cargar", revisar_ordenes: "cargar", contactos: "cargar", punteo: "cargarPunteo", rutas: "cargarMontajes", planificar: "cargarTodo" };
  const url = (a, n, t) => "pedidos.html?anyo=" + a + "&orden=" + n + (t ? "&tab=" + t : "");
  const urlLado = (a, n, t) => (a ? url(a, n, t) + "&" : "pedidos.html?") + "lado=1";   // lado=1: pedidos.html carga solo la ficha, sin la lista
  const cabe = () => innerWidth >= 800;   // caben las dos mitades
  function leer(h) {   // enlace → [año, orden, pestaña], o null si no es una orden
    try { const u = new URL(h, location.href), p = u.searchParams, a = +p.get("anyo"), n = +p.get("orden"); return u.origin === location.origin && /\/pedidos(\.html)?$/.test(u.pathname) && a && n ? [a, n, p.get("tab") || ""] : null; } catch (e) { return null; }
  }

  let caja, marco, k = "", listo = false, tocada = false, pend = null;
  const ficha = () => marco && marco.contentWindow;
  const sinGrabar = () => { if (doc) return false; try { const w = ficha(); return !!(k && w.almmaSinGrabar && w.almmaSinGrabar()) && !confirm("En la orden " + k + " hay algo escrito sin grabar.\n\n¿Seguir sin grabarlo?"); } catch (e) { return false; } };

  function montar() {
    const s = document.createElement("style"); s.id = "lado_css"; s.textContent = `
#lado{position:fixed;inset:0 0 0 50vw;z-index:99990;display:flex;flex-direction:column;background:#fff;border-left:4px solid #1f3f6b;font:16px/1.3 -apple-system,"Segoe UI",Roboto,Arial,sans-serif}
#lado[hidden]{display:none} body.lado-todo #lado{left:0;border:0}
#lado .vb{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;background:#1f3f6b;color:#fff} #lado .vb b{flex:1;min-width:120px}
#lado .vb button{font-family:inherit;font-size:15px;font-weight:600;min-height:40px;padding:6px 14px;margin:0;border:0;border-radius:10px;background:#fff;color:#2c1721;cursor:pointer} #lado .vb button:hover{background:#dcc8a6}
#lado .m{flex:1;display:flex;position:relative} #lado iframe{border:0;flex:1;width:100%;position:relative} #lado .m::before{content:"Abriendo…";position:absolute;inset:0;display:grid;place-items:center;color:#65565d}
body.con-lado{width:50vw!important;max-width:50vw!important}
@media(max-width:799px){#lado{left:0;border:0} #lado .td{display:none} body.con-lado{width:auto!important;max-width:none!important}}
@media print{#lado{display:none!important} body.con-lado{width:auto!important;max-width:none!important}}`;
    document.head.appendChild(s);
    const r = document.createElement("style"); r.id = "lado_marca"; document.head.appendChild(r);
    caja = document.createElement("aside"); caja.id = "lado"; caja.hidden = true; caja.setAttribute("aria-label", "Orden");
    caja.innerHTML = '<div class="vb"><b></b><button type="button" class="ap" title="Abrirla en su propia ventana">↗ Aparte</button><button type="button" class="td">Toda la pantalla</button><button type="button" class="ce">✕ Cerrar</button></div><div class="m"></div>';
    document.body.appendChild(caja);
    caja.querySelector(".ce").onclick = () => cerrar(); caja.querySelector(".td").onclick = () => todo(!document.body.classList.contains("lado-todo"));
    caja.querySelector(".ap").onclick = () => { if (doc) { const u = doc.src.replace("&ver=1", ""); cerrar(); return void abrirDeVerdad(u, "_blank"); } const [a, n] = k.split("/"); if (cerrar()) abrirDeVerdad(url(a, n), "_blank"); };
  }

  /* Media pantalla de verdad: las normas de la página para pantallas estrechas miran el ancho de la ventana entera. Mientras la orden está al lado,
     se les cambia la cuenta (el doble de píxeles, la mitad de «vw») y las ventanas y avisos fijos se quedan en la mitad izquierda. Al cerrar, todo como estaba. */
  let deshacer = null, ojo = null; const vistos = new Set();
  function encoge(st) {
    const pon = (p, v) => { const a = st.getPropertyValue(p), i = st.getPropertyPriority(p); st.setProperty(p, v, i); const q = st.getPropertyValue(p); deshacer.push(() => { if (st.getPropertyValue(p) === q) st.setProperty(p, a, i); }); };
    for (const p of [...st]) { const v = st.getPropertyValue(p); if (/[\d.]vw/.test(v)) pon(p, v.replace(/([\d.]+)vw/g, (_, x) => x / 2 + "vw")); }
    if (st.position === "fixed") { if (st.right && st.right !== "auto") pon("right", "calc(50vw + " + st.right + ")"); if (st.left === "50%") pon("left", "25vw"); }
  }
  function normas(l) {
    for (const r of l) {
      if (r.media && r.cssRules) { const a = r.media.mediaText, b = a.replace(/((?:min|max)-width\s*:\s*)([\d.]+)px/g, (_, x, n) => x + n * 2 + "px"); if (a !== b) { r.media.mediaText = b; deshacer.push(() => r.media.mediaText = a); } }
      if (r.style && r.selectorText) encoge(r.style);
      if (r.cssRules && r.cssRules.length) normas(r.cssRules);
    }
  }
  function hojas() { for (const h of document.styleSheets) { if (vistos.has(h) || /^lado_/.test((h.ownerNode || {}).id || "")) continue; try { const l = h.cssRules; vistos.add(h); normas(l); } catch (e) {} } }   // las de otros sitios no se pueden leer
  function encoger(si) {
    if (si === !!deshacer) return;
    if (si) {
      deshacer = []; vistos.clear(); hojas(); document.querySelectorAll('[style*="fixed"]').forEach(e => { if (!caja.contains(e)) encoge(e.style); });
      ojo = new MutationObserver(() => hojas()); ojo.observe(document.head, { childList: true });   // estilos que llegan después (el buscador, el calendario…)
    } else { ojo.disconnect(); deshacer.reverse().forEach(f => f()); deshacer = null; }
    document.body.classList.toggle("con-lado", si);
    dispatchEvent(new CustomEvent("almma-lado", { detail: si }));   // el Punteo esconde columnas
    dispatchEvent(new Event("resize"));   // mapas y tablas se ajustan al sitio nuevo
  }

  /* un documento al lado (facturas): la misma mitad derecha con otra página. almmaLado.documento(dirección, título) */
  let doc = null;
  function quitarDoc() { if (!doc) return; doc.remove(); doc = null; if (marco) marco.style.display = ""; }
  function documento(u, titulo) {
    if (!cabe()) return void abrirDeVerdad(u, "_blank");
    if (sinGrabar()) return;
    if (!caja) montar();
    if (k && !doc && listo) try { ficha().cerrarPanel(); } catch (e) {}
    quitarDoc(); if (marco) marco.style.display = "none";
    doc = document.createElement("iframe"); doc.title = titulo; doc.src = u; caja.querySelector(".m").append(doc);
    k = titulo; caja.querySelector("b").textContent = titulo; caja.hidden = false; encoger(true);
  }
  function abrir(a, n, tab) {
    if (doc) { quitarDoc(); k = ""; }
    const nueva = a + "/" + n;
    if (k === nueva && !tab) return;
    if (k !== nueva && sinGrabar()) return;
    if (!caja) montar();
    k = nueva; caja.querySelector("b").textContent = "Orden " + k; caja.hidden = false; encoger(cabe());
    if (!cabe() && !(history.state || {}).almmaLado) history.pushState({ ...(history.state || {}), almmaLado: true }, "");
    const h = "anyo=" + a + "&orden=" + n; document.getElementById("lado_marca").textContent = `a[href$="${h}"],a[href*="${h}&"]{background:#dcc8a6!important;color:#2c1721!important;border-radius:6px;box-shadow:0 0 0 3px #dcc8a6}`;
    dispatchEvent(new CustomEvent("almma-orden", { detail: k }));   // Órdenes marca la fila
    if (listo) return void ficha().irAOrden(a, n, tab);
    pend = [a, n, tab]; if (!marco) crear(a, n, tab);   // si aún se está cargando, al acabar abre la última que se ha pedido
  }
  // Órdenes la llama tras la primera búsqueda: la ficha se carga vacía por detrás y ya la primera orden sale casi al momento
  function preparar() { if (marco || !cabe()) return; if (!caja) montar(); crear(); }
  function crear(a, n, tab) {
    marco = document.createElement("iframe"); marco.title = "Ficha de la orden"; marco.src = urlLado(a, n, tab);
    marco.onload = () => { try {
      const w = ficha(), d = w.document, s = d.createElement("style"); if (typeof w.irAOrden !== "function") { listo = false; return; }
      s.textContent = "#menubar,#toolbar{display:none!important}"; d.head.appendChild(s);   // sin su menú: aquí sacaría de la pantalla
      w.cerrarFicha = () => cerrar();   // la ✕ de la ficha
      d.getElementById("panel_detalle").addEventListener("change", () => tocada = true);
      d.getElementById("panel_detalle").addEventListener("click", e => { if (e.target.closest("button") && !e.target.closest(".tab-btn")) tocada = true; });
      listo = true; if (window.almmaLadoListo) window.almmaLadoListo(w);
      if (pend && k && (pend[0] !== a || pend[1] !== n)) w.irAOrden(...pend);
    } catch (e) { console.warn("orden al lado:", e.message); } };
    if (doc) marco.style.display = "none"; caja.querySelector(".m").prepend(marco);
  }
  function todo(si) { document.body.classList.toggle("lado-todo", si); caja.querySelector(".td").textContent = si ? "Media pantalla" : "Toda la pantalla"; }
  function cerrar(atras) {
    if (!k) return true;
    if (sinGrabar()) { if (atras) history.pushState({ ...(history.state || {}), almmaLado: true }, ""); return false; }
    quitarDoc(); k = ""; caja.hidden = true; todo(false); encoger(false); document.getElementById("lado_marca").textContent = "";
    dispatchEvent(new CustomEvent("almma-orden", { detail: "" }));
    if (listo) try { ficha().cerrarPanel(); } catch (e) {} else if (marco) { marco.remove(); marco = null; }
    if (tocada) {
      tocada = false; if (window.refrescarAvisos) window.refrescarAvisos();
      const f = window[RECARGA[pagina]], y = scrollY; if (typeof f === "function") Promise.resolve(f()).then(() => scrollTo(0, y)).catch(e => console.warn("recargar:", e.message));
    }
    if (!atras && (history.state || {}).almmaLado) history.back();
    return true;
  }
  addEventListener("popstate", () => { if (k && !(history.state || {}).almmaLado) cerrar(true); });
  addEventListener("resize", e => { if (k && e.isTrusted) encoger(cabe()); });   // se agranda o se encoge la ventana con la orden abierta

  const abrirDeVerdad = window.open;
  const propia = window.irAOrden, fichaAqui = () => { const p = document.getElementById("panel_detalle"); return p && p.style.display === "flex"; };   // solo en Órdenes
  const ir = pagina === "pedidos" ? (a, n, t) => !cabe() || fichaAqui() ? propia(a, n, t) : abrir(a, n, t) : pagina === "agenda" ? (a, n, t) => verFicha({ n: a + "/" + n, cli: "", anyo: a, orden: n }, t) : abrir;
  window.irAOrden = ir;   // lo usan también la bandeja de avisos y el Punteo
  window.almmaLado = { cerrar, todo, preparar, cabe, documento, abierta: () => k };
  if (pagina === "agenda") return;
  window.open = function (u) { const o = u && leer(u); if (!o) return abrirDeVerdad.apply(window, arguments); ir(...o); return null; };
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !e.target.closest) return;
    const a = e.target.closest("a[href]"), o = a && !a.dataset.abrir && leer(a.getAttribute("href")); if (!o) return;
    e.preventDefault(); ir(...o);
  }, true);   // antes que volver.js, que lo abriría en otra ventana
  // Esc cierra la orden, si no hay otra ventana abierta encima de la mitad izquierda (esa va primero)
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !k) return;
    for (let x = document.elementFromPoint(innerWidth / 4, innerHeight / 2); x && x !== document.body && x !== caja; x = x.parentElement) if (x.tagName === "DIALOG" || getComputedStyle(x).position === "fixed") return;
    cerrar();
  }, true);
})();
