/* Buscador de las guías de ayuda (ayuda_staff.html, ayuda_tienda.html).
   Pone una barra fija arriba; al escribir solo quedan los apartados (cada <h2> con lo que lleva debajo) que tienen TODAS las palabras,
   sin tildes ni mayúsculas, y las coincidencias salen en amarillo. En las tablas, solo quedan las filas que coinciden (si el título del apartado no coincide).
   Intro = siguiente coincidencia, Escape = borrar. No sale al imprimir. */
(function () {
  const base = c => c.normalize("NFD")[0].toLowerCase();             // un carácter → uno (para poder pintar en el sitio exacto)
  const norm = s => Array.from(s, base).join("");
  // raíz sencilla: «albaranes» = «albarán», «tarifas» = «tarifa», «repetidos» = «repetida»
  const raiz = p => { p = /[nrldzj]es$/.test(p) ? p.slice(0, -2) : p.replace(/s$/, ""); return p.length >= 5 ? p.replace(/[ao]$/, "") : p; };
  const palabras = q => norm(q).split(/\s+/).map(raiz).filter(p => p.length >= 2);

  function montar() {
    const h1 = document.querySelector("h1"); if (!h1) return;
    const css = document.createElement("style");
    css.textContent = `#ba_barra{position:sticky;top:0;z-index:50;background:#fff;padding:8px 0 10px;border-bottom:1px solid #e5e7eb;margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#ba_q{flex:1;min-width:200px;font-size:16px;padding:9px 12px;border:2px solid #1e3a8a;border-radius:8px}
#ba_barra button{font-size:14px;padding:8px 12px;border:1px solid #d1d5db;border-radius:8px;background:#f3f4f6;cursor:pointer}
#ba_info{font-size:13px;color:#4b5563;width:100%}
mark.ba{background:#fde047;padding:0 1px;border-radius:2px}mark.ba.act{background:#f97316;color:#fff}
.ba_oculto{display:none!important}
@media print{#ba_barra{display:none}}`;
    document.head.appendChild(css);

    // Apartados: lo que hay antes del primer <h2> y cada <h2> con lo que lleva debajo
    const grupos = []; let g = { cab: null, nodos: [] };
    for (let n = h1.nextSibling; n; n = n.nextSibling) {
      if (n.nodeType === 1 && n.tagName === "H2") { grupos.push(g); g = { cab: n, nodos: [n] }; }
      else if (n.nodeType === 1 && n.tagName !== "SCRIPT") g.nodos.push(n);
    }
    grupos.push(g);
    const bloques = grupos.filter(x => x.nodos.length).map(x => {
      const w = document.createElement("div"); w.className = "ba_bloque";
      x.nodos[0].parentNode.insertBefore(w, x.nodos[0]); x.nodos.forEach(n => w.appendChild(n));
      return { w, cab: x.cab, texto: norm(w.textContent) };
    });

    const barra = document.createElement("div"); barra.id = "ba_barra";
    barra.innerHTML = '<input id="ba_q" type="search" placeholder="🔍 Buscar en la ayuda: albarán, factura, cita, festivos…" autocomplete="off">'
      + '<button type="button" id="ba_sig" title="Siguiente (Intro)">▼ Siguiente</button><button type="button" id="ba_borrar">✕ Borrar</button><div id="ba_info"></div>';
    h1.insertAdjacentElement("afterend", barra);
    const q = barra.querySelector("#ba_q"), info = barra.querySelector("#ba_info");
    let marcas = [], actual = -1, t = null;

    function quitarMarcas() {
      document.querySelectorAll("mark.ba").forEach(m => { const p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
      document.querySelectorAll(".ba_oculto").forEach(e => e.classList.remove("ba_oculto"));
      marcas = []; actual = -1;
    }
    function pintar(raiz, ps) {
      const tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest("script,style,#ba_barra") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      const nodos = []; while (tw.nextNode()) nodos.push(tw.currentNode);
      nodos.forEach(n => {
        const tx = n.nodeValue, nt = norm(tx), trozos = [];
        ps.forEach(p => { let i = nt.indexOf(p); while (i >= 0) { trozos.push([i, i + p.length]); i = nt.indexOf(p, i + p.length); } });
        if (!trozos.length) return;
        trozos.sort((a, b) => a[0] - b[0]);
        const fr = document.createDocumentFragment(); let pos = 0;
        trozos.forEach(([a, b]) => { if (a < pos) return; fr.appendChild(document.createTextNode(tx.slice(pos, a)));
          const m = document.createElement("mark"); m.className = "ba"; m.textContent = tx.slice(a, b); fr.appendChild(m); pos = b; });
        fr.appendChild(document.createTextNode(tx.slice(pos)));
        n.parentNode.replaceChild(fr, n);
      });
    }
    function buscar() {
      quitarMarcas();
      const ps = palabras(q.value);
      if (!ps.length) { info.textContent = ""; return; }
      let n = 0;
      bloques.forEach(b => {
        if (!ps.every(p => b.texto.includes(p))) { b.w.classList.add("ba_oculto"); return; }
        n++;
        // si el título del apartado no lo dice, en sus tablas solo quedan las filas que coinciden
        if (!(b.cab && ps.some(p => norm(b.cab.textContent).includes(p))))
          b.w.querySelectorAll("tr").forEach(tr => { if (!tr.querySelector("th") && !ps.some(p => norm(tr.textContent).includes(p))) tr.classList.add("ba_oculto"); });
        pintar(b.w, ps);
      });
      marcas = Array.from(document.querySelectorAll("mark.ba")).filter(m => m.offsetParent !== null);
      info.textContent = n ? n + (n === 1 ? " apartado" : " apartados") + " · " + marcas.length + " coincidencias (Intro = siguiente)" : "No hay nada con «" + q.value.trim() + "». Prueba con otra palabra.";
    }
    function siguiente() {
      if (!marcas.length) return;
      if (actual >= 0) marcas[actual].classList.remove("act");
      actual = (actual + 1) % marcas.length;
      const m = marcas[actual]; m.classList.add("act");
      const y = m.getBoundingClientRect().top + window.scrollY - barra.offsetHeight - 20;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
    q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(buscar, 200); });
    q.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); clearTimeout(t); if (!marcas.length) buscar(); siguiente(); }
      if (e.key === "Escape") { q.value = ""; buscar(); }
    });
    barra.querySelector("#ba_sig").onclick = () => { if (!marcas.length) buscar(); siguiente(); };
    barra.querySelector("#ba_borrar").onclick = () => { q.value = ""; buscar(); q.focus(); };
    const pre = new URLSearchParams(location.search).get("buscar");   // ayuda_staff.html?buscar=albarán
    if (pre) { q.value = pre; buscar(); siguiente(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
})();
