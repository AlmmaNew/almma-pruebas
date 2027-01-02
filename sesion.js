// ALMMA · sesion.js (27-11-2026)
// Si se pierde la sesión (cerrada en otra pestaña, caducada, cuenta bloqueada…), lleva a «Iniciar sesión» y, al entrar,
// se vuelve a la misma pantalla (login.html?volver=…). Antes las pantallas enseñaban «permission denied for …».
// Va en todas las pantallas que piden usuario, justo DESPUÉS de la librería de Supabase y ANTES de crear el cliente
// (supabase.createClient), porque vigila las peticiones del navegador. NO va en las páginas públicas (login, cita,
// valoracion; factura_imprimir con ?t= se lo salta sola).
(function () {
  const CLAVE = "sb-gdwrbhcklpemxseudchu-auth-token";   // donde guarda la sesión la librería de Supabase
  const SERVIDOR = "gdwrbhcklpemxseudchu.supabase.co";
  const pagina = location.pathname.split("/").pop() || "";
  if (pagina === "factura_imprimir.html" && new URLSearchParams(location.search).get("t")) return;   // factura por QR: sin sesión a propósito

  // ---------- casillas de números sin flechas (Arturo, 01-01-2027): las cantidades se escriben ----------
  // Ni con el ratón, ni con la rueda (cambiaba un importe sin querer al bajar por la pantalla), ni con ↑ ↓ del teclado.
  const sinFlechas = document.createElement("style");
  sinFlechas.textContent = 'input[type="number"]{-moz-appearance:textfield!important;appearance:textfield!important}input[type="number"]::-webkit-inner-spin-button,input[type="number"]::-webkit-outer-spin-button{-webkit-appearance:none!important;margin:0!important}';
  (document.head || document.documentElement).appendChild(sinFlechas);
  const esNumero = e => e && e.tagName === "INPUT" && e.type === "number";
  document.addEventListener("keydown", e => { if ((e.key === "ArrowUp" || e.key === "ArrowDown") && esNumero(e.target)) e.preventDefault(); }, true);
  document.addEventListener("wheel", e => { if (esNumero(e.target) && e.target === document.activeElement) e.target.blur(); }, { capture: true, passive: true });

  // ---------- MODO VISTA («Ver como una tienda», Administración, SQL 188) ----------
  // La pestaña que abre Administración trae la sesión de la tienda en un «paquete» de localStorage con su mismo window.name;
  // aquí se pasa a sessionStorage (solo esta pestaña) y la librería de Supabase la usa allí: la sesión del superusuario no se toca.
  // En modo vista NO se guarda nada: se cortan las escrituras a la base de datos, las subidas y las funciones.
  const VISTA = "almma_vista";
  try {
    const paq = JSON.parse(localStorage.getItem("almma_vista_entrega") || "null");
    if (paq && window.name && paq.id === window.name && Date.now() - paq.t < 120000) {
      sessionStorage.setItem(CLAVE, JSON.stringify(paq.session));
      sessionStorage.setItem(VISTA, JSON.stringify({ nombre: paq.nombre, tienda: paq.tienda }));
      localStorage.removeItem("almma_vista_entrega");
    }
  } catch (e) {}
  let vista = null;
  try { vista = JSON.parse(sessionStorage.getItem(VISTA) || "null"); } catch (e) {}
  window.ALMMA_VISTA = vista;
  const almacen = vista ? sessionStorage : localStorage;   // dónde está la sesión de ESTA pestaña
  if (vista && window.supabase && window.supabase.createClient) {
    const crear = window.supabase.createClient;
    window.supabase.createClient = function (u, k, o) {
      o = Object.assign({}, o); o.auth = Object.assign({}, o.auth, { storage: sessionStorage, storageKey: CLAVE });
      return crear.call(this, u, k, o);
    };
  }
  // funciones que solo LEEN (las demás se cortan en modo vista)
  const SOLO_LEER = /^(mi_|mis_|soy_|is_|es_|puede_|current_|nombres_|ordenes_con_chat_sin_leer$|condicion_24_48$|condiciones_aceptadas$|condiciones_pedido$|antes_de_completar$|coste_anular_reserva$|reserva_fecha_tienda$|entrega_24_48_tienda$|incidencia_abierta_de$|fabricantes_para_instrucciones$|facturas_pendientes$|factura_publica$|tarifa_de_tienda$|precio_tarifa_tienda$|tiendas_activas$)/;
  function cortar(url, metodo, cuerpo) {
    if (metodo === "GET" || metodo === "HEAD") return false;
    if (/\/auth\/v1\/(token|logout)\b/.test(url)) return false;                         // renovar o cerrar la sesión (la de esta pestaña)
    if (/\/storage\/v1\/object\/(sign|list)\//.test(url)) return false;                 // ver fotos y archivos
    const rpc = url.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/i);
    if (rpc) return !SOLO_LEER.test(rpc[1]);
    // «Mi equipo» lee la lista de personas con la función de usuarios (solo «listar»; crear o cambiar contraseña, no)
    if (/\/functions\/v1\/admin-usuarios\b/.test(url)) { try { return JSON.parse(cuerpo).accion !== "listar"; } catch (e) { return true; } }
    return true;   // insertar, cambiar o borrar en tablas, subir archivos, funciones del servidor
  }
  function avisoVista() {
    let w = window; try { if (window.top !== window && window.top.location.origin === location.origin) w = window.top; } catch (e) {}
    const d = w.document, id = "almma_vista_aviso";
    if (d.getElementById(id)) return;
    const el = d.createElement("div"); el.id = id;
    el.style.cssText = "position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:2147483647;background:#6d28d9;color:#fff;padding:10px 18px;border-radius:10px;font:600 14px sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)";
    el.textContent = "👁 Modo vista: esto no se guarda (solo se puede mirar).";
    d.body.appendChild(el); setTimeout(() => el.remove(), 3500);
  }
  function franjaVista() {
    if (window.top !== window) return;   // dentro de «Mi tienda» ya la pone la pantalla de fuera
    const f = document.createElement("div");
    f.style.cssText = "position:sticky;top:0;z-index:2147483646;background:#6d28d9;color:#fff;font:600 13px/1.4 sans-serif;padding:7px 14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap";
    f.innerHTML = "<span>👁 Estás viendo la web como <b></b> · solo mirar: no se guarda nada</span>";
    f.querySelector("b").textContent = (vista.nombre || "") + (vista.tienda ? " (" + vista.tienda + ")" : "");
    const b = document.createElement("button");
    b.textContent = "✕ Salir de la vista";
    b.style.cssText = "margin-left:auto;background:#fff;color:#6d28d9;border:none;border-radius:6px;padding:4px 12px;font-weight:700;cursor:pointer";
    b.onclick = salirVista;
    f.appendChild(b);
    document.body.insertBefore(f, document.body.firstChild);
  }
  async function salirVista() {
    try {   // cierra SOLO esta sesión de la tienda (no las suyas)
      const s = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
      if (s && s.access_token) await fetchOriginalVista("https://" + SERVIDOR + "/auth/v1/logout?scope=local", { method: "POST", headers: { Authorization: "Bearer " + s.access_token, apikey: CLAVE_PUBLICA() } });
    } catch (e) {}
    sessionStorage.removeItem(CLAVE); sessionStorage.removeItem(VISTA);
    window.close();
    setTimeout(() => location.replace("admin.html?tab=vista"), 300);
  }
  let clavePublica = "";
  const CLAVE_PUBLICA = () => clavePublica;
  const fetchOriginalVista = window.fetch;
  if (vista) {
    if (document.body) franjaVista(); else document.addEventListener("DOMContentLoaded", franjaVista);
  }

  // ¿Sigue guardada la sesión en este aparato? Con mala cobertura la librería no consigue renovarla (dura 1 hora) y manda la petición
  // sin usuario, pero la sesión no se ha perdido: no hay que llevar a nadie al login (Arturo, 21-12-2026: Mi día se quedaba en blanco).
  // Si de verdad está cerrada o anulada, la librería la borra de aquí.
  const sesionGuardada = () => { try { const s = JSON.parse(almacen.getItem(CLAVE) || "null"); return s && s.refresh_token ? (s.user && s.user.id) || true : false; } catch (e) { return false; } };
  window.haySesionGuardada = sesionGuardada;

  let yendo = false;
  function irAlLogin() {
    if (vista) { sessionStorage.removeItem(VISTA); sessionStorage.removeItem(CLAVE); alert("La vista de la tienda se ha cerrado. Vuelve a abrirla desde Administración."); window.close(); return; }
    if (yendo) return;
    yendo = true;
    let w = window;   // dentro de «Mi tienda» (pantalla metida en otra) se cambia la de fuera
    try { if (window.top !== window && window.top.location.origin === location.origin) w = window.top; } catch (e) {}
    const pag = w.location.pathname.split("/").pop() || "";
    const conDatos = pag + w.location.search;
    // mismo filtro que login.html: solo páginas .html de esta web
    const volver = /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9=,&_-]*)?$/.test(conDatos) ? conDatos : /^[A-Za-z0-9_-]+\.html$/.test(pag) ? pag : "";
    w.location.replace("login.html" + (volver && pag !== "inicio.html" ? "?volver=" + encodeURIComponent(volver) : ""));
  }
  window.irAlLogin = irAlLogin;

  // 0) Segundo código (SQL 224): sesión abierta solo con la contraseña en una cuenta que lo tiene activado → al login, que lo pide.
  //    (Quien manda es la base de datos, que sin el código no enseña nada; esto evita ver las pantallas vacías.)
  if (!vista) try {
    const s = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (s && s.access_token && ((s.user && s.user.factors) || []).some(f => f.status === "verified")) {
      const nivel = JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal;
      if (nivel === "aal1") irAlLogin();
    }
  } catch (e) {}

  // 1) Una petición a la base de datos sale SIN usuario (la librería manda la clave pública como si fuera el usuario):
  //    la sesión se ha perdido. Las de inicio de sesión (/auth/v1/) no cuentan.
  const fetchOriginal = window.fetch;
  if (fetchOriginal) {
    window.fetch = function (entrada, opciones) {
      try {
        const url = typeof entrada === "string" ? entrada : (entrada && entrada.url) || String(entrada || "");
        if (url.indexOf(SERVIDOR) >= 0) {
          const h = new Headers((opciones && opciones.headers) || (entrada && entrada.headers) || undefined);
          const clave = h.get("apikey"), autorizacion = h.get("Authorization");
          if (clave) clavePublica = clave;
          const metodo = String((opciones && opciones.method) || (entrada && entrada.method) || "GET").toUpperCase();
          // «Salir» de una pantalla en modo vista: cerrar SOLO esta sesión (nunca las de la tienda) y salir de la vista
          if (vista && /\/auth\/v1\/logout\b/.test(url) && !/scope=local/.test(url)) {
            const r = fetchOriginal.call(this, url.replace(/([?&])scope=[a-z]+/, "$1scope=local").replace(/logout(?!\?)/, "logout?scope=local"), opciones);
            sessionStorage.removeItem(VISTA);
            setTimeout(() => { window.close(); location.replace("admin.html?tab=vista"); }, 300);
            return r;
          }
          if (vista && cortar(url, metodo, opciones && typeof opciones.body === "string" ? opciones.body : "")) {
            console.warn("Modo vista: cortado", metodo, url.split("?")[0]);
            avisoVista();
            return Promise.resolve(new Response(JSON.stringify({ message: "Modo vista: no se guarda nada", code: "VISTA" }), { status: 403, headers: { "Content-Type": "application/json" } }));
          }
          if (url.indexOf("/auth/v1/") < 0 && clave && autorizacion === "Bearer " + clave) {
            if (sesionGuardada()) return Promise.reject(new TypeError("Failed to fetch (sin cobertura para renovar la sesión)"));
            irAlLogin();
          }
        }
      } catch (e) { /* nunca estorbar a la petición */ }
      let r = null; try { r = loMio.apply(this, arguments); } catch (e) { r = null; }   // quién soy y qué permisos tengo: sin esperar al servidor
      if (r) return r;
      r = fetchOriginal.apply(this, arguments);
      try { espera(typeof entrada === "string" ? entrada : (entrada && entrada.url) || String(entrada || ""), r); } catch (e) {}
      return r;
    };
  }

  // 1 ter) Abrir más rápido (30-12-2026, aviso de Arturo: dos segundos en abrir cada pantalla). Todas preguntaban al servidor, en fila y varias veces,
  //    quién es el usuario (/auth/v1/user) y su propia fila de «staff» antes de enseñar nada. Lo primero ya está en la sesión guardada; lo segundo se
  //    recuerda en este navegador y se vuelve a mirar por detrás cada 5 minutos (un cambio de permisos se nota en la pantalla siguiente).
  //    Esto solo decide qué se enseña: quien protege los datos es la base de datos, que comprueba el usuario en cada consulta.
  const MIO = "almma_yo", SIN_COPIA = /^(login|perfil|mi-dia|index)?(\.html)?$/.test(pagina);   // Mi perfil lo cambia; Mi día lleva lo suyo
  function loMio(entrada, opciones) {
    const url = typeof entrada === "string" ? entrada : (entrada && entrada.url) || String(entrada || "");
    if (SIN_COPIA || url.indexOf(SERVIDOR) < 0 || !/\/auth\/v1\/user$|\/rest\/v1\/staff\?/.test(url)) return null;
    if (String((opciones && opciones.method) || (entrada && entrada.method) || "GET").toUpperCase() !== "GET") return null;
    const s = JSON.parse(almacen.getItem(CLAVE) || "null"), h = new Headers((opciones && opciones.headers) || (entrada && entrada.headers) || undefined);
    if (!s || !s.user || !s.user.id || h.get("Authorization") !== "Bearer " + s.access_token || !(s.expires_at * 1000 > Date.now() + 5000)) return null;
    const responde = t => Promise.resolve(new Response(t, { status: 200, headers: { "Content-Type": "application/json" } }));
    if (/\/user$/.test(url)) return responde(JSON.stringify(s.user));
    const p = new URL(url).searchParams;
    if (p.get("user_id") !== "eq." + s.user.id || [...p.keys()].some(x => x !== "user_id" && x !== "select") || /object/.test(h.get("Accept") || "")) return null;
    const lee = () => { try { const g = JSON.parse(almacen.getItem(MIO) || "null"); return g && g.uid === s.user.id ? g : null; } catch (e) { return null; } };
    const q = p.get("select") || "", yo = this, args = arguments, g = lee(), c = g && g.q[q];
    const pide = () => fetchOriginal.apply(yo, args).then(r => { if (r.ok) r.clone().text().then(t => { const n = lee() || { uid: s.user.id, q: {} };
      if (/^\[\{/.test(t)) n.q[q] = { t: Date.now(), b: t }; else delete n.q[q]; try { almacen.setItem(MIO, JSON.stringify(n)); } catch (e) {} }).catch(() => {}); return r; });
    if (!c || Date.now() - c.t > 86400000) return pide();
    if (Date.now() - c.t > 300000) pide().catch(() => {});
    return responde(c.b);
  }

  // 1 bis) ⏳ Icono de espera mientras llegan los resultados (30-12-2026, petición de Arturo). Vale para todas las pantallas de oficina.
  //    Solo cuentan las peticiones que nacen de abrir la pantalla, de un clic, de Intro o de cambiar un desplegable (y las que vienen encadenadas):
  //    lo que la web mira sola cada rato no lo enciende. No sale si se tarda menos de un cuarto de segundo, y no tapa ni bloquea nada.
  const SIN_ESPERA = /^(mi-dia|montador|login|factura_imprimir)\.html$/.test(pagina);   // Mi día tiene su propia cola sin cobertura
  const DE_FONDO = /\/rest\/v1\/(rpc\/(avisos_de_la_oficina|reservas_fecha_oficina|devoluciones_con_plazo|ordenes_con_chat_sin_leer)|avisos|avisos_cambios_tienda|mensajes_orden|tiendas_logo|staff|ausencias\w*)\b|\/auth\/v1\//;
  let enCurso = 0, accion = Date.now(), ultimoFin = 0, reloj = null, tope = null, caja = null;
  function espera(url, promesa) {
    const ahora = Date.now();
    if (SIN_ESPERA || url.indexOf(SERVIDOR) < 0 || DE_FONDO.test(url) || !(enCurso || ahora - accion < 1200 || ahora - ultimoFin < 150)) return;
    enCurso++; clearTimeout(tope); tope = setTimeout(() => { enCurso = 0; quitarEspera(); }, 60000);   // por si una no contesta nunca
    if (!reloj) reloj = setTimeout(ponerEspera, 250);
    const fin = () => { enCurso = Math.max(0, enCurso - 1); ultimoFin = Date.now(); if (!enCurso) setTimeout(() => { if (!enCurso) quitarEspera(); }, 120); };
    promesa.then(fin, fin);
  }
  function ponerEspera() {
    if (!enCurso || !document.body || document.body.classList.contains("pt")) return;   // pt = pantallas de tienda
    if (!caja) {
      const s = document.createElement("style"); s.id = "lado_espera";
      s.textContent = "#espera{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:2147483000;display:flex;align-items:center;gap:14px;padding:16px 24px;background:#fff;color:#2c1721;border:3px solid #2c1721;border-radius:16px;box-shadow:0 12px 34px #0004;font:700 18px/1.2 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;pointer-events:none}" +
        "#espera[hidden]{display:none}#espera i{width:30px;height:30px;box-sizing:border-box;border:5px solid #eadfb8;border-top-color:#2c1721;border-radius:50%;animation:espera .8s linear infinite}@keyframes espera{to{transform:rotate(1turn)}}" +
        "body.con-lado>#espera{left:25vw}@media(max-width:799px){body.con-lado>#espera{left:50%}}@media print{#espera{display:none!important}}";
      document.head.appendChild(s);
      caja = document.createElement("div"); caja.id = "espera"; caja.setAttribute("role", "status"); caja.innerHTML = "<i></i><span>Un momento…</span>";
    }
    if (!caja.isConnected) document.body.appendChild(caja);
    caja.hidden = false;
  }
  function quitarEspera() { clearTimeout(reloj); reloj = null; clearTimeout(tope); if (caja) caja.hidden = true; }
  ["click", "change"].forEach(t => document.addEventListener(t, () => accion = Date.now(), true));
  document.addEventListener("keydown", e => { if (e.key === "Enter") accion = Date.now(); }, true);

  // 2) Se cierra la sesión en otra pestaña o ventana de ALMMA.
  //    (En modo vista la sesión es solo de esta pestaña: lo que pase en las demás no le afecta.)
  if (!vista) window.addEventListener("storage", e => {
    if ((e.key === CLAVE || e.key === null) && !localStorage.getItem(CLAVE)) irAlLogin();
  });

  // 3) Al volver a la pestaña, si había sesión al abrirla y ya no está.
  let habia = false;
  try { habia = !!almacen.getItem(CLAVE); } catch (e) {}
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    try {
      if (almacen.getItem(CLAVE)) habia = true;
      else if (habia) irAlLogin();
    } catch (e) {}
  });
})();
