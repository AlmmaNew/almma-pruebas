/* ALMMA · los filtros de cada pantalla se recuerdan al salir y volver a entrar (30-12-2026, petición de Arturo).
   - En este navegador, para la misma persona y SOLO durante el día: al día siguiente la pantalla empieza limpia,
     para que nadie eche de menos una orden por un filtro viejo.
   - Si vuelve con filtros puestos, lo dice en amarillo, con cuáles son y «✕ Quitar filtros».
   - Se guarda lo que haya al salir de la pantalla, y solo lo que sea distinto de como sale de fábrica.
   Uso, cuando los desplegables ya están llenos:
     await Filtros.recordar({ campos: { id: "Nombre" }, donde: ".barra", antes: false, alCambiar: () => pintar(),
       extra: { clave: { leer, poner, texto } } })   // extra = lo que no es una casilla (botones, semana…)
   «donde» = hueco del aviso (dentro, al final; con antes: true, justo delante). Devuelve true si ha puesto alguno. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const K = "almma_filtros_" + (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
  const el = id => document.getElementById(id), val = e => e.type === "checkbox" ? (e.checked ? "1" : "") : e.value;
  const hoy = () => new Date().toLocaleDateString("sv-SE");
  const quien = () => { try { const k = Object.keys(localStorage).find(x => /^sb-.+-auth-token$/.test(x)); return JSON.parse(localStorage.getItem(k)).user.id; } catch (e) { return ""; } };
  const poner = (e, v) => { if (e.type === "checkbox") e.checked = v === "1"; else if (e.tagName !== "SELECT" || [...e.options].some(o => o.value === v)) e.value = v; };
  // en una parte de la pantalla que ahora no se ve (otra pestaña). Los guardados en «Más filtros» sí cuentan
  const tapado = e => { for (let p = e.parentElement; p; p = p.parentElement) if (p.style.display === "none") return true; return false; };
  const F = window.Filtros = { base: {} };
  F.recordar = async function (cfg) {
    const ids = Object.keys(cfg.campos).filter(el), extra = cfg.extra || {}, baseX = {}, base = F.base; let caja = null, puestos = false;
    ids.forEach(i => base[i] = val(el(i))); Object.keys(extra).forEach(k => baseX[k] = extra[k].leer());
    const guardar = () => {
      const c = {}, x = {};
      ids.forEach(i => { const v = val(el(i)); if (v !== base[i]) c[i] = v; }); Object.keys(extra).forEach(k => { const v = extra[k].leer(); if (v !== baseX[k]) x[k] = v; });
      try { if (Object.keys(c).length + Object.keys(x).length) localStorage.setItem(K, JSON.stringify({ dia: hoy(), uid: quien(), c, x })); else localStorage.removeItem(K); } catch (e) {}
    };
    const texto = i => { const e = el(i), n = esc(cfg.campos[i]); if (e.type === "checkbox") return "<b>" + n + "</b>" + (e.checked ? "" : ": no");
      const v = e.tagName === "SELECT" ? (e.selectedOptions[0] || {}).textContent : /^\d{4}-\d\d-\d\d$/.test(e.value) ? e.value.split("-").reverse().join("/") : e.value; return n + ": <b>" + esc(v || "—") + "</b>"; };
    const aviso = () => {
      if (!caja) return;
      const l = ids.filter(i => val(el(i)) !== base[i] && !tapado(el(i))).map(texto).concat(Object.keys(extra).filter(k => extra[k].leer() !== baseX[k]).map(k => "<b>" + esc(extra[k].texto()) + "</b>"));
      caja.style.display = l.length ? "flex" : "none"; const h = "🔎 Filtros puestos · " + l.join(" · "), s = caja.firstChild; if (s.innerHTML !== h) s.innerHTML = h;
    };
    let g = null; try { g = JSON.parse(localStorage.getItem(K) || "null"); } catch (e) {}
    if (g && g.dia === hoy() && g.uid === quien()) {
      for (const k of Object.keys(g.x || {})) if (extra[k]) { await extra[k].poner(g.x[k]); puestos = true; }
      for (const i of ids) if (i in (g.c || {})) { poner(el(i), g.c[i]); if (val(el(i)) !== base[i]) puestos = true; }
    }
    if (puestos) {
      const d = document.querySelector(cfg.donde);
      if (d) {
        caja = document.createElement("div"); caja.id = "filtros_puestos"; caja.className = "nopr";
        caja.style.cssText = "display:none;flex:1 1 100%;align-items:center;gap:6px 14px;flex-wrap:wrap;box-sizing:border-box;margin:4px 0;padding:8px 12px;background:#f3ebdc;border:2px solid #e0b100;border-radius:12px;color:#2c1721;font-size:15px;line-height:1.35;text-align:left";
        caja.innerHTML = '<span style="flex:1;min-width:180px;overflow-wrap:anywhere"></span><button type="button" style="flex:none;width:auto;min-height:40px;margin:0;padding:6px 14px;border:2px solid #1f3f6b;border-radius:10px;background:#fff;color:#2c1721;font-size:15px;font-weight:600;cursor:pointer">✕ Quitar filtros</button>';
        if (cfg.antes) { caja.style.flex = "none"; caja.style.margin = "10px 0"; d.before(caja); } else d.append(caja);
        caja.lastChild.onclick = async () => {
          for (const k of Object.keys(extra)) if (extra[k].leer() !== baseX[k]) await extra[k].poner(baseX[k]);
          ids.forEach(i => poner(el(i), base[i])); aviso(); document.dispatchEvent(new Event("almma-filtros")); cfg.alCambiar();
        };
        const luego = () => setTimeout(aviso, 0);
        ["change", "input", "click"].forEach(t => document.addEventListener(t, luego)); aviso();
      }
    }
    addEventListener("pagehide", guardar); document.addEventListener("visibilitychange", () => { if (document.hidden) guardar(); });
    document.dispatchEvent(new Event("almma-filtros"));   // «Más filtros (N en uso)» de menu_oficina.js
    return puestos;
  };
})();
