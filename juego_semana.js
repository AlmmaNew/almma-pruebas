/* «Cuadra la semana» (27-12-2026, petición de Arturo): repartir los montajes de una semana inventada entre dos equipos. Solo Inicio de la OFICINA.
   Reglas: 8 horas por equipo y día, una sola zona por equipo y día, y lo que pide cada montaje (día del cliente, urgente, mercancía por llegar, equipo que ya fue).
   Una semana nueva cada día, igual para todos (sale de la fecha). Se hace partiendo de un reparto que cuadra, así que siempre tiene solución; vale cualquiera que cumpla.
   Lo de hoy se guarda solo en el navegador; a la base de datos solo va el recuento sin nombres (juego_cuenta.js). Cambiar semana() cambia la semana del día. */
(function () {
  const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes"], TOPE = 8, GUARDA = "almma_juego_semana";
  const ZONAS = [["Sagunto", "#1666a3"], ["Gandia", "#b45309"], ["Llíria", "#15803d"], ["Torrent", "#7c3aed"], ["Alzira", "#be123c"], ["Requena", "#0f766e"]];
  const GENTE = ["Ruiz", "Soler", "Ferrer", "Ibáñez", "Peris", "Navarro", "Climent", "Ortega", "Blasco", "Vidal", "Marín", "Puig", "Esteve", "Lozano", "Roca", "Cano", "Sanchis", "Gil"];
  const COSAS = { 8: ["Vestidor a medida", "Casa completa"], 6: ["Dormitorio juvenil", "Salón y comedor"], 5: ["Armario de correderas", "Dos dormitorios"], 4: ["Dormitorio de matrimonio", "Composición de salón"], 3: ["Mesa, sillas y aparador", "Armario pequeño"], 2: ["Sofá", "Canapé y colchón"] };
  const REPARTOS = [[8], [5, 3], [6, 2], [4, 4], [5, 2], [4, 3], [3, 3, 2], [4, 2, 2]];
  const hoy = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (e) { return {}; } };
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function azar(semilla) {
    let a = 2166136261; for (const c of String(semilla)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const mezcla = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

  // hueco = día * 2 + equipo (0 o 1)
  function semana(semilla) {
    const r = azar(semilla), cerrado = {}, fiesta = r() * 5 | 0;
    cerrado[fiesta * 2] = cerrado[fiesta * 2 + 1] = "🎉 Festivo";
    const quien = r() * 2 | 0; mezcla([0, 1, 2, 3, 4].filter(d => d !== fiesta), r).slice(0, 2).forEach(d => cerrado[d * 2 + quien] = "🏖 Vacaciones");
    const libres = mezcla([...Array(10).keys()].filter(h => !cerrado[h]), r);          // 6 huecos
    const z = mezcla(ZONAS.map((_, i) => i), r), zonas = [z[0], z[0], z[1], z[1], z[2], z[3]], rep = mezcla(REPARTOS, r), gente = mezcla(GENTE, r), M = [];
    libres.forEach((h, i) => rep[i].forEach(horas => M.push({ horas, zona: zonas[i], sol: h, que: COSAS[horas][r() * 2 | 0] })));
    const abiertos = [...new Set(libres.map(h => h >> 1))];
    mezcla(M, r).forEach((m, i) => {
      m.n = gente[i]; const d = m.sol >> 1, tipo = i % 5;
      if (i > 6) return;                                                             // siete con condición, el resto donde quepan
      if (tipo === 0) m.dia = d;
      else if (tipo === 1 && abiertos.some(x => x > d)) m.max = d;
      else if (tipo === 2 && abiertos.some(x => x < d)) m.min = d;
      else if (tipo === 3) m.eq = m.sol % 2;
      else if (tipo === 4) m.dia = d;
    });
    return { M: mezcla(M, r), cerrado };
  }
  const pide = m => m.dia !== undefined ? "🙋 Solo puede el " + DIAS[m.dia] : m.max !== undefined ? "⚡ Como tarde, el " + DIAS[m.max] : m.min !== undefined ? "📦 Mercancía lista el " + DIAS[m.min] : m.eq !== undefined ? "👷 Le toca al Equipo " + (m.eq + 1) : "";
  function fallos(W, pos, h) {   // qué no cuadra en un hueco
    const l = W.M.filter((_, i) => pos[i] === h), f = [], t = l.reduce((s, m) => s + m.horas, 0), d = h >> 1, z = [...new Set(l.map(m => ZONAS[m.zona][0]))];
    if (t > TOPE) f.push("Se pasa " + (t - TOPE) + " h");
    if (z.length > 1) f.push("Mezcla zonas: " + z.join(" y "));
    l.forEach(m => {
      if (m.dia !== undefined && m.dia !== d) f.push(m.n + " solo puede el " + DIAS[m.dia]);
      if (m.max !== undefined && d > m.max) f.push(m.n + " es urgente: tarde");
      if (m.min !== undefined && d < m.min) f.push("Lo de " + m.n + " no ha llegado aún");
      if (m.eq !== undefined && m.eq !== h % 2) f.push(m.n + " es del Equipo " + (m.eq + 1));
    });
    return f;
  }
  const HUECOS = [...Array(10).keys()];
  const cuadra = (W, pos) => pos.every(p => p !== null && !W.cerrado[p]) && HUECOS.every(h => !fallos(W, pos, h).length);

  let v = null, W = null, pos = [], sel = null, dia = 0, pistas = 0, hecho = false, contado = false; const $ = s => v.querySelector(s);
  function nueva(semilla, d) { W = semana(semilla); pos = W.M.map(() => null); sel = null; dia = d; pistas = 0; hecho = false; contado = false; }
  function guardar() { if (dia) try { localStorage.setItem(GUARDA, JSON.stringify({ dia, pos, pistas, hecho, contado })); } catch (e) {} boton(); }
  function ficha(i) {
    const m = W.M[i], p = pide(m);
    return '<button type="button" class="js-f' + (sel === i ? " sel" : "") + '" data-m="' + i + '" draggable="' + !hecho + '" aria-pressed="' + (sel === i) + '" style="--z:' + ZONAS[m.zona][1] + '"><b>' + m.n + " · " + m.horas + " h</b><i>" + ZONAS[m.zona][0] + "</i><small>" + m.que + "</small>" + (p ? "<u>" + p + "</u>" : "") + "</button>";
  }
  function pintar() {
    const lx = $("#js_l") ? $("#js_l").scrollLeft : 0, quedan = pos.map((p, i) => p === null ? i : -1).filter(i => i >= 0);
    $("#js_sub").textContent = dia ? "La semana de hoy" : "Para practicar";
    $("#js_l").innerHTML = quedan.map(ficha).join("") || '<p class="js-vac">' + (hecho ? "🎉 ¡Semana cuadrada! " + (pistas ? "Con " + pistas + (pistas === 1 ? " pista." : " pistas.") : "Y sin una sola pista.") : "Está todo puesto, pero hay algo en rojo que no cuadra.") + "</p>";
    $("#js_q").textContent = hecho ? "Todos tienen su día" : sel !== null ? "Ahora toca el día y el equipo para " + W.M[sel].n : quedan.length ? "Sin día: " + quedan.length + ". Toca uno y luego su hueco" : "Toca un montaje para moverlo";
    let t = '<div class="js-e"></div><div class="js-e">Equipo 1</div><div class="js-e">Equipo 2</div>';
    DIAS.forEach((d, k) => {
      t += '<div class="js-d">' + d[0].toUpperCase() + d.slice(1) + "</div>";
      if (W.cerrado[k * 2] && W.cerrado[k * 2] === W.cerrado[k * 2 + 1]) { t += '<div class="js-h cerr todo">' + W.cerrado[k * 2] + "</div>"; return; }
      [0, 1].forEach(e => {
        const h = k * 2 + e; if (W.cerrado[h]) { t += '<div class="js-h cerr">' + W.cerrado[h] + "</div>"; return; }
        const l = pos.map((p, i) => p === h ? i : -1).filter(i => i >= 0), f = fallos(W, pos, h), s = l.reduce((a, i) => a + W.M[i].horas, 0);
        t += '<div class="js-h' + (f.length ? " mal" : l.length ? " bien" : "") + '" data-h="' + h + '">' + l.map(ficha).join("") + (f.length ? '<p class="js-x">' + f.map(esc).join("<br>") + "</p>" : "") +
          (sel !== null && pos[sel] !== h ? '<button type="button" class="js-aqui" aria-label="Poner a ' + W.M[sel].n + " el " + d + ", Equipo " + (e + 1) + '">Poner aquí</button>' : "") + '<span class="js-s">' + s + " de " + TOPE + " h</span></div>";
      });
    });
    $("#js_t").innerHTML = t;
    $("#js_p").innerHTML = hecho ? '<button type="button" class="js-pr" data-a="otra">Otra semana para practicar</button>' + (dia ? "<span>Mañana sale una nueva.</span>" : "")
      : (sel !== null && pos[sel] !== null ? '<button type="button" data-a="quitar">Quitarle el día</button>' : "") + '<button type="button" data-a="pista">💡 Una pista</button><button type="button" data-a="vaciar"' + (quedan.length === pos.length ? " disabled" : "") + ">Empezar de nuevo</button>";
    $("#js_l").scrollLeft = lx;
  }
  const cuenta = fin => { if (window.contarJuego) contarJuego("semana", fin); };
  function poner(i, h) { if (hecho || i === null) return; pos[i] = h; sel = null; if (!contado) { contado = true; cuenta(false); } if (cuadra(W, pos)) { hecho = true; cuenta(true); } guardar(); pintar(); if (hecho) $("#js_l").scrollIntoView({ block: "nearest" }); }
  function pista() {   // lleva uno a su sitio del reparto que cuadra
    const mal = W.M.map((m, i) => i).filter(i => pos[i] !== W.M[i].sol), i = mal.find(i => pos[i] !== null && fallos(W, pos, pos[i]).length) ?? mal.find(i => pos[i] === null) ?? mal[0];
    if (i === undefined) return; pistas++; poner(i, W.M[i].sol);
    const b = v.querySelector('[data-m="' + i + '"]'); if (b) { b.classList.add("nuevo"); b.scrollIntoView({ block: "nearest" }); }
  }
  function abrir() {
    if (!v) crear();
    const h = hoy(), g = leer();
    if (!W || (dia && dia !== h)) { nueva("semana" + h, h); if (g.dia === h && Array.isArray(g.pos) && g.pos.length === pos.length) { pos = g.pos; pistas = g.pistas || 0; contado = !!g.contado; hecho = cuadra(W, pos); } }
    pintar(); v.showModal(); $("#js_x").focus();
  }
  function crear() {
    const st = document.createElement("style");
    st.textContent = `
#js_b{display:inline-flex;align-items:center;gap:9px;padding:7px 15px 7px 11px;border:3px solid #2c1721;border-radius:14px;background:#fff;color:#2c1721;font:inherit;line-height:1.2;text-align:left;cursor:pointer;} #js_b:hover{background:#f3ebdc;}
#js_b em{font-style:normal;font-size:25px;} #js_b b{display:block;font-size:16.5px;} #js_b span span{display:block;font-size:13.5px;color:#65565d;}
#js{width:min(1060px,calc(100vw - 16px));max-width:none;max-height:calc(100dvh - 16px);box-sizing:border-box;border:3px solid #2c1721;border-radius:18px;padding:18px 20px;background:#fdfbf5;color:#2c1721;font-family:inherit;font-size:16px;line-height:1.35;overflow-x:hidden;}
#js::backdrop{background:rgba(29,26,18,.6);} #js p{margin:0;} #js button{font-family:inherit;color:#2c1721;}
#js .js-cab{display:flex;gap:12px;align-items:flex-start;} #js h2{margin:0;flex:1;font-size:24px;line-height:1.2;} #js h2 small{display:block;font-size:15px;font-weight:500;color:#65565d;} #js_x{border:2px solid #2c1721;background:#fff;border-radius:10px;padding:7px 13px;font-size:17px;cursor:pointer;}
#js .js-r{margin:8px 0 14px;color:#433d2d;} 
#js .js-g{display:grid;grid-template-columns:250px minmax(0,1fr);gap:18px;align-items:start;} #js_q{font-weight:700;margin-bottom:8px!important;min-height:2.7em;} #js_l{display:grid;gap:7px;}
#js .js-f{display:block;width:100%;text-align:left;border:2px solid #2c1721;border-left:9px solid var(--z);border-radius:10px;background:#fff;padding:6px 9px;font-size:15px;line-height:1.3;cursor:pointer;} #js .js-f:hover{background:#f3ebdc;}
#js .js-f.sel{background:#dcc8a6;} #js .js-f.nuevo{background:#dcfce7;} #js .js-f b{font-size:16px;margin-right:7px;white-space:nowrap;} #js .js-f i{font-style:normal;font-weight:700;color:var(--z);} #js .js-f.sel i{color:#2c1721;} #js .js-f small{display:block;font-size:14px;color:#433d2d;} #js .js-f u{display:block;text-decoration:none;font-weight:700;font-size:14px;}
#js_t{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);gap:7px;} #js .js-e{font-weight:700;text-align:center;} #js .js-d{font-weight:700;padding:8px 6px 0 0;}
#js .js-h{display:flex;flex-direction:column;gap:6px;min-height:66px;box-sizing:border-box;border:2px dashed #b9ae8e;border-radius:12px;padding:7px;} #js .js-h.bien{border:2px solid #15803d;background:#f0fdf4;} #js .js-h.mal{border:2px solid #c2410c;background:#fff7ed;}
#js .js-h.cerr{border:0;background:#ece5d0;color:#65565d;min-height:0;justify-content:center;text-align:center;} #js .js-h.todo{grid-column:2/4;padding:10px;} #js .js-s{margin-top:auto;font-size:14px;text-align:right;color:#65565d;} #js .js-x{color:#9a3412;font-weight:700;font-size:14.5px;}
#js .js-aqui{border:2px dashed #1666a3;border-radius:9px;background:#eff4ff;color:#1666a3;font-weight:700;font-size:15px;padding:9px 4px;cursor:pointer;} #js .js-vac{font-weight:700;font-size:18px;padding:6px 0;}
#js_p{display:flex;flex-wrap:wrap;align-items:center;gap:9px 12px;margin-top:14px;} #js_p button{border:2px solid #2c1721;border-radius:11px;background:#fff;font-size:16px;font-weight:600;padding:9px 15px;cursor:pointer;} #js_p button:disabled{opacity:.45;cursor:default;} #js_p .js-pr{border-color:#1666a3;background:#1666a3;color:#fff;}
#js button:focus-visible,#js_b:focus-visible{outline:3px solid #f59e0b;outline-offset:2px;}
@media (max-width:700px){#js{padding:0 11px 13px;} #js .js-cab{padding-top:13px;} #js h2{font-size:21px;} #js .js-r{font-size:15px;} #js .js-g{display:block;}
#js .js-izq{position:sticky;top:0;z-index:2;background:#fdfbf5;margin:0 -11px 10px;padding:8px 11px;border-bottom:2px solid #2c1721;} #js_q{min-height:0;margin-bottom:6px!important;} #js_l{display:flex;overflow-x:auto;padding-bottom:4px;} #js_l .js-f{flex:0 0 172px;}
#js_t{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;} #js .js-e:first-child{display:none;} #js .js-d{grid-column:1/3;padding:6px 0 0;} #js .js-h.todo{grid-column:1/3;} #js .js-h{padding:5px;min-height:56px;} #js .js-h .js-f{padding:5px 6px;border-left-width:7px;} #js_b span span{display:none;} #js_b,.cabini #jo_b{flex:1 1 0;padding:6px 7px;gap:6px;} #js_b em,.cabini #jo_b em{font-size:20px;} #js_b b,.cabini #jo_b b{font-size:15px;line-height:1.15;}}`;
    document.head.appendChild(st);
    v = document.createElement("dialog"); v.id = "js"; v.setAttribute("aria-labelledby", "js_n");
    v.innerHTML = '<div class="js-cab"><h2 id="js_n">Cuadra la semana<small id="js_sub"></small></h2><button type="button" id="js_x" aria-label="Cerrar el juego">✕</button></div>' +
      '<p class="js-r">Dale día y equipo a todos los montajes. Cada equipo hace <b>8 horas al día como mucho</b> y va a <b>una sola zona</b> cada día.</p>' +
      '<div class="js-g"><div class="js-izq"><p id="js_q" aria-live="polite"></p><div id="js_l"></div></div><div><div id="js_t"></div><div id="js_p"></div></div></div>';
    document.body.appendChild(v);
    v.addEventListener("click", e => {
      if (e.target.closest("#js_x")) return v.close();
      const a = e.target.closest("[data-a]"), m = e.target.closest("[data-m]"), h = e.target.closest("[data-h]");
      if (a) {
        if (a.dataset.a === "pista") return pista();
        if (a.dataset.a === "quitar") return poner(sel, null);
        if (a.dataset.a === "otra") { nueva("practica" + Math.random(), 0); pintar(); v.scrollTop = 0; return; }
        pos = pos.map(() => null); sel = null; guardar(); return pintar();
      }
      if (hecho) return;
      if (sel !== null && h && pos[sel] !== +h.dataset.h) return poner(sel, +h.dataset.h);
      if (m) { sel = sel === +m.dataset.m ? null : +m.dataset.m; pintar(); const b = v.querySelector('[data-m="' + m.dataset.m + '"]'); if (b) b.focus({ preventScroll: true }); }
    });
    // con el ratón también se puede arrastrar
    v.addEventListener("dragstart", e => { const m = e.target.closest && e.target.closest("[data-m]"); if (!m || hecho) return; sel = +m.dataset.m; e.dataTransfer.setData("text/plain", ""); e.dataTransfer.effectAllowed = "move"; });
    v.addEventListener("dragover", e => { if (sel !== null && e.target.closest("[data-h],#js_l")) e.preventDefault(); });
    v.addEventListener("drop", e => { const h = e.target.closest("[data-h]"); if (sel === null) return; e.preventDefault(); if (h) poner(sel, +h.dataset.h); else if (e.target.closest("#js_l")) poner(sel, null); });
    v.addEventListener("dragend", () => { if (sel !== null) { sel = null; pintar(); } });
  }
  function boton() {
    const b = document.getElementById("js_b"), g = leer(); if (!b) return; const mio = g.dia === hoy();
    b.innerHTML = '<em aria-hidden="true">🧩</em><span><b>Cuadra la semana</b><span>' + (mio && g.hecho ? "La de hoy, hecha. Hay más" : mio && g.pos.some(p => p !== null) ? "La de hoy, a medias" : "Reparte los montajes") + "</span></span>";
  }
  window.montarJuegoSemana = function (fila) {   // la llama inicio.html, solo para la oficina
    if (!fila || document.getElementById("js_b")) return;
    if (!v) crear();
    const b = document.createElement("button"); b.type = "button"; b.id = "js_b"; b.onclick = abrir; fila.appendChild(b); boton();
  };
  window.montarJuegoSemana.prueba = { semana, cuadra, fallos };   // para comprobarlo
})();
