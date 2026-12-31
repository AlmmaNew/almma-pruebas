// ALMMA · fondo_tienda.js (14-12-2026, petición de Arturo)
// Fondo «de escritorio» en las pantallas de las TIENDAS: el logo de ALMMA y el de la tienda (Mi equipo → Datos de la tienda,
// tabla tiendas_logo), muy suaves (8 %) y fijos ABAJO: la tienda a la izquierda y ALMMA a la derecha. Va POR ENCIMA de todo como una marca de agua transparente (detrás quedaba tapado por
// las tablas blancas); no estorba: no recoge clics y se mezcla con «multiply» para no aclarar el texto. Tiendas: su logo + el de ALMMA; oficina, montadores y DeCA: solo el de ALMMA. Opacidad 13 %.
// El logo de la tienda se ESTIRA hasta su recuadro (se guarda reducido a 400×200 y si no quedaba más pequeño que el de ALMMA).
// Desde el 31-12-2026 se ve SOLO en Inicio (tiendas, oficina…); en las pantallas de trabajo no.
// No sale al imprimir ni dentro de «Mi tienda» (pantalla metida en otra). Usa el `client` de Supabase de la propia página.
(function () {
  if (window.top !== window) return;
  const CACHE = "almma_fondo_v4";

  // logo de ALMMA escrito como texto (el original es una foto con fondo oscuro, que de fondo quedaría como un cuadrado gris).
  // Una sola palabra: la caja beige va detrás de la segunda «m» con el propio texto, así no se separa («Alm ma») según la letra.
  function pintar(logo, tienda) {
    if (document.getElementById("fondo_tienda")) return;
    const st = document.createElement("style");
    st.textContent = "#fondo_tienda{position:fixed;inset:0;z-index:2147483000;pointer-events:none;mix-blend-mode:multiply;display:flex;flex-direction:row;align-items:flex-end;justify-content:space-between;gap:4vw;padding:0 3vw 5vh;opacity:.08}" +
      "#fondo_tienda img{width:min(42vw,560px);height:min(26vh,260px);object-fit:contain;object-position:left bottom;filter:grayscale(.2)}" +
      "#fondo_tienda .almma{font-family:Georgia,'Times New Roman',serif;font-size:clamp(70px,9vw,170px);line-height:1;margin-left:auto;color:#1aa3d6;white-space:nowrap;letter-spacing:.01em}" +
      "#fondo_tienda .almma span{background:#d8c3a0;color:#3b2330;padding:0 .04em}" +
      "@media (max-width:700px){#fondo_tienda{padding:0 3vw 9vh}#fondo_tienda img{width:46vw;height:18vh}#fondo_tienda .almma{font-size:13vw}}" +
      // pantallas de TIENDA (Arturo): su logo más grande y «Almma» más pequeño
      "#fondo_tienda.tienda img{width:min(56vw,760px);height:min(34vh,340px)}#fondo_tienda.tienda .almma{font-size:clamp(44px,5vw,96px)}" +
      "@media (max-width:700px){#fondo_tienda.tienda img{width:62vw;height:22vh}#fondo_tienda.tienda .almma{font-size:8vw}}" +
      "@media print{#fondo_tienda{display:none!important}}";
    document.head.appendChild(st);
    const d = document.createElement("div"); d.id = "fondo_tienda"; if (tienda) d.className = "tienda"; d.setAttribute("aria-hidden", "true");
    if (logo) { const i = document.createElement("img"); i.src = logo; i.alt = ""; d.appendChild(i); }
    // 31-12-2026: en las pantallas de trabajo estorbaba al leer: solo se ve en Inicio. En las demás el elemento sigue (oculto), porque
    // estilo_tienda.css mira si existe «#fondo_tienda.tienda» para saber que ha entrado una tienda.
    if (!/(^|\/)inicio(\.html)?$/.test(location.pathname)) d.style.display = "none"; else d.style.zIndex = -1;   // en Inicio, por detrás de los recuadros
    const a = document.createElement("div"); a.className = "almma"; a.innerHTML = "Alm<span>m</span>a"; d.appendChild(a);
    document.body.appendChild(d);
  }

  async function iniciar() {
    let cli; try { cli = client; } catch (e) { return; }   // el cliente de Supabase de la página
    if (!cli || !cli.auth) return;
    const { data: { user } } = await cli.auth.getUser().catch(() => ({ data: {} }));
    if (!user) return;
    try {   // lo ya visto en esta pestaña sale al momento, sin esperar a la base de datos
      const c = JSON.parse(sessionStorage.getItem(CACHE) || "null");
      if (c && c.u === user.id) { if (c.ver) pintar(c.logo, c.t); return; }
    } catch (e) {}
    const guarda = (ver, logo, t) => { try { sessionStorage.setItem(CACHE, JSON.stringify({ u: user.id, ver, logo: logo || null, t: !!t })); } catch (e) {} if (ver) pintar(logo, t); };
    // oficina, montadores y DeCA: solo el logo de ALMMA
    const { data: st, error: e1 } = await cli.from("staff").select("user_id").eq("user_id", user.id).maybeSingle();
    if (e1) return;   // sin respuesta clara no se apunta nada: se vuelve a mirar en la siguiente pantalla
    if (st) return guarda(true, null);
    // tienda: su logo + el de ALMMA
    const { data: dep, error: e2 } = await cli.from("dependientes").select("tienda_id").eq("user_id", user.id).maybeSingle();
    if (e2) return;
    if (!dep || !dep.tienda_id) return guarda(false, null);
    let logo = null;
    try { const r = await cli.from("tiendas_logo").select("logo").eq("tienda_id", dep.tienda_id).maybeSingle(); logo = (r.data && r.data.logo) || null; } catch (e) {}
    guarda(true, logo, true);
  }
  window.fondoTiendaOlvidar = () => { try { sessionStorage.removeItem(CACHE); } catch (e) {} };   // tras cambiar el logo
  if (document.readyState === "complete") iniciar(); else window.addEventListener("load", iniciar);
})();
