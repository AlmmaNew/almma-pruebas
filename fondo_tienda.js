// ALMMA · fondo_tienda.js (14-12-2026, petición de Arturo)
// Fondo «de escritorio» en las pantallas de las TIENDAS: el logo de ALMMA y el de la tienda (Mi equipo → Datos de la tienda,
// tabla tiendas_logo), muy suaves y fijos. Va POR ENCIMA de todo como una marca de agua transparente (detrás quedaba tapado por
// las tablas blancas); no estorba: no recoge clics y se mezcla con «multiply» para no aclarar el texto. Tiendas: su logo + el de ALMMA; oficina, montadores y DeCA: solo el de ALMMA. Opacidad 13 %.
// No sale al imprimir ni dentro de «Mi tienda» (pantalla metida en otra). Usa el `client` de Supabase de la propia página.
(function () {
  if (window.top !== window) return;
  const CACHE = "almma_fondo_v2";

  // logo de ALMMA dibujado (el original es una foto con fondo oscuro, que de fondo quedaría como un cuadrado gris)
  const ALMMA = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 160">' +
    '<rect x="318" y="22" width="118" height="116" fill="#d8c3a0"/>' +
    '<text x="20" y="118" font-family="Georgia,\'Times New Roman\',serif" font-size="118" fill="#1aa3d6">Alm</text>' +
    '<text x="322" y="118" font-family="Georgia,\'Times New Roman\',serif" font-size="118" fill="#3b2330">m</text>' +
    '<text x="430" y="118" font-family="Georgia,\'Times New Roman\',serif" font-size="118" fill="#1aa3d6">a</text></svg>');

  function pintar(logo) {
    if (document.getElementById("fondo_tienda")) return;
    const st = document.createElement("style");
    st.textContent = "#fondo_tienda{position:fixed;inset:0;z-index:2147483000;pointer-events:none;mix-blend-mode:multiply;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;opacity:.13}" +
      "#fondo_tienda img{max-width:min(50vw,460px);max-height:22vh;object-fit:contain;filter:grayscale(.2)}" +
      "#fondo_tienda img.almma{max-width:min(34vw,340px)}" +
      "@media (max-width:700px){#fondo_tienda img{max-width:80vw;max-height:26vh}#fondo_tienda img.almma{max-width:70vw}}" +
      "@media print{#fondo_tienda{display:none!important}}";
    document.head.appendChild(st);
    const d = document.createElement("div"); d.id = "fondo_tienda"; d.setAttribute("aria-hidden", "true");
    if (logo) { const i = document.createElement("img"); i.src = logo; i.alt = ""; d.appendChild(i); }
    const a = document.createElement("img"); a.src = ALMMA; a.alt = ""; a.className = "almma"; d.appendChild(a);
    document.body.appendChild(d);
  }

  async function iniciar() {
    let cli; try { cli = client; } catch (e) { return; }   // el cliente de Supabase de la página
    if (!cli || !cli.auth) return;
    const { data: { user } } = await cli.auth.getUser().catch(() => ({ data: {} }));
    if (!user) return;
    try {   // lo ya visto en esta pestaña sale al momento, sin esperar a la base de datos
      const c = JSON.parse(sessionStorage.getItem(CACHE) || "null");
      if (c && c.u === user.id) { if (c.ver) pintar(c.logo); return; }
    } catch (e) {}
    const guarda = (ver, logo) => { try { sessionStorage.setItem(CACHE, JSON.stringify({ u: user.id, ver, logo: logo || null })); } catch (e) {} if (ver) pintar(logo); };
    // oficina, montadores y DeCA: solo el logo de ALMMA
    const { data: st } = await cli.from("staff").select("solo_montajes, solo_deca").eq("user_id", user.id).maybeSingle();
    if (st) return guarda(true, null);
    // tienda: su logo + el de ALMMA
    const { data: dep } = await cli.from("dependientes").select("tienda_id").eq("user_id", user.id).maybeSingle();
    if (!dep || !dep.tienda_id) return guarda(false, null);
    let logo = null;
    try { const r = await cli.from("tiendas_logo").select("logo").eq("tienda_id", dep.tienda_id).maybeSingle(); logo = (r.data && r.data.logo) || null; } catch (e) {}
    guarda(true, logo);
  }
  window.fondoTiendaOlvidar = () => { try { sessionStorage.removeItem(CACHE); } catch (e) {} };   // tras cambiar el logo
  if (document.readyState === "complete") iniciar(); else window.addEventListener("load", iniciar);
})();
