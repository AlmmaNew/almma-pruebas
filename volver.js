/* ALMMA · botón «← Volver» común (22-11-2026, petición de Arturo: «volver a la página anterior en todas las pantallas»).
   Se carga con <script src="volver.js" defer></script> en el <head> de cada pantalla.
   - Vuelve a la pantalla anterior de ALMMA (como la flecha del navegador). Si no la hay (pestaña nueva, enlace directo,
     app instalada recién abierta), va a Inicio.
   - Lo coloca solo: en la barra de botones de arriba (#toolbar, #topbar, #menubar, header, .top, #barra) justo antes
     del primer botón; si la pantalla no tiene barra, añade una franja fina arriba del todo.
   - No se pone en las pantallas que ya tienen su propio «Volver» (botón con onclick="volver()"), ni al imprimir.
   - No se carga en login.html ni en inicio.html (Inicio es la pantalla de partida).
   VENTANAS (26-12-2026, petición de Arturo: «se quedan muchas abiertas en segundo plano»): las pantallas de ALMMA que se abren aparte usan
   siempre la MISMA ventana cada una (almma_pedidos, almma_planificar, almma_factura_imprimir…) y «← Volver» la CIERRA en vez de abrir otro Inicio
   dentro. Con Ctrl o el botón central del ratón se sigue abriendo una pestaña nueva. Si en la ventana que ya está abierta hay algo escrito sin grabar
   (window.almmaSinGrabar), no se pisa: se abre otra. WhatsApp, mapas, fotos y PDF no pasan por aquí. */
(function () {
  const RAIZ = "almma_raiz_", abrirDeVerdad = window.open.bind(window);
  // pantalla de ALMMA → nombre de su ventana; "" si no es nuestra. En «Ver como una tienda» y en la app instalada, como siempre
  function nombreVentana(url) {
    try {
      if (window.ALMMA_VISTA || matchMedia("(display-mode: standalone)").matches || navigator.standalone) return "";
      const u = new URL(url, location.href), m = u.pathname.match(/([\w-]+)\.html$/);
      return url && u.origin === location.origin && m ? "almma_" + m[1] : "";
    } catch (e) { return ""; }
  }
  function abrirVentana(url, nombre) {
    const destino = new URL(url, location.href).href;
    let w = abrirDeVerdad("", nombre);
    if (!w) return null;
    let ocupada = false;
    try { ocupada = !!(w.almmaSinGrabar && w.almmaSinGrabar()); } catch (e) {}
    if (ocupada) { nombre += "_" + Date.now(); w = abrirDeVerdad("", nombre); if (!w) return null; }
    try { localStorage.setItem(RAIZ + nombre, JSON.stringify({ u: destino, t: Date.now() })); } catch (e) {}
    try { if (w.location.href === destino) w.location.reload(); else w.location.href = destino; } catch (e) { w.location.href = destino; }
    try { w.focus(); } catch (e) {}
    return w;
  }
  window.open = function (url, marco, opciones) {
    const n = marco === "_blank" && !opciones ? nombreVentana(url) : "";
    return n ? abrirVentana(url, n) : abrirDeVerdad.apply(null, arguments);
  };
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[target="_blank"]'), n = a && !a.hasAttribute("download") ? nombreVentana(a.getAttribute("href")) : "";
    if (n && abrirVentana(a.href, n)) e.preventDefault();   // si el navegador no deja, sigue el enlace normal
  });
  // esta página es la primera de una ventana aparte: «Volver» la cierra
  if (/^almma_/.test(window.name)) try {
    const m = JSON.parse(localStorage.getItem(RAIZ + window.name) || "null");
    if (m) { localStorage.removeItem(RAIZ + window.name); if (m.u === location.href && Date.now() - m.t < 120000) history.replaceState({ ...(history.state || {}), almmaRaiz: true }, ""); }
  } catch (e) {}
  const esRaiz = () => !!(history.state && history.state.almmaRaiz);
  function cerrarVentana() {
    try { if (window.opener && !window.opener.closed) window.opener.focus(); } catch (e) {}
    window.close();
    setTimeout(() => { if (!window.closed) location.href = "inicio.html"; }, 400);   // el navegador no ha dejado cerrarla
  }
  window.almmaEsVentana = esRaiz;
  window.almmaCerrarVentana = cerrarVentana;
  function hayAnteriorDeAlmma() {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1; }
    catch (e) { return false; }
  }
  function volverAtras() {
    if (esRaiz()) cerrarVentana();
    else if (hayAnteriorDeAlmma()) history.back();
    else if (document.referrer && history.length === 1 && new URL(document.referrer).origin === location.origin) cerrarVentana();   // pestaña abierta con Ctrl
    else location.href = "inicio.html";
  }
  window.almmaVolverAtras = volverAtras;

  function poner() {
    if (document.getElementById("btn_volver_comun")) return;
    // la pantalla ya trae su propio «Volver»
    if (document.querySelector('[onclick^="volver("]')) return;
    // factura abierta desde el QR, sin sesión: no hay pantalla anterior de ALMMA
    if (/factura_imprimir\.html$/.test(location.pathname) && new URLSearchParams(location.search).has("t")) return;

    const est = document.createElement("style");
    est.textContent =
      "#btn_volver_comun{cursor:pointer;font-weight:600;white-space:nowrap}" +
      "#franja_volver{display:flex;padding:8px 16px;background:#fff;border-bottom:1px solid #e2e8f0}" +
      "#franja_volver #btn_volver_comun{background:#fff;color:#334155;border:1px solid #cbd5e1;border-radius:8px;padding:7px 14px;font-size:14px}" +
      "#franja_volver #btn_volver_comun:hover{background:#f1f5f9}" +
      "@media print{#btn_volver_comun,#franja_volver{display:none !important}}";
    document.head.appendChild(est);

    const b = document.createElement("button");
    b.id = "btn_volver_comun";
    b.type = "button";
    b.className = "secondary";
    b.textContent = "← Volver";
    b.title = "Volver a la pantalla anterior";
    b.addEventListener("click", volverAtras);

    // primera barra que exista, por este orden de preferencia
    const sitio = ["#toolbar", "#topbar", "header", "#menubar", ".top", "#barra"]
      .map(s => document.querySelector(s)).find(Boolean);
    if (sitio) {
      // justo antes del primer botón o enlace de la barra (aunque esté dentro de un grupo)
      const antes = sitio.querySelector("button, a");
      if (antes) antes.parentNode.insertBefore(b, antes);
      else sitio.insertBefore(b, sitio.firstChild);
    } else {
      const franja = document.createElement("div");
      franja.id = "franja_volver";
      franja.className = "noprint";
      franja.appendChild(b);
      document.body.insertBefore(franja, document.body.firstChild);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poner);
  else poner();
})();
