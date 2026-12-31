/* «Carga el camión» (27-12-2026, petición de Arturo): juego corto para los ratos libres. En el Inicio de las TIENDAS (arriba a la derecha) y en Mi día de los montadores, con un botón que lo abre.
   Un camión distinto cada día, el mismo para todos, y después todos los que se quiera. Hay que llenar la caja con los muebles, sin girarlos.
   Los camiones se generan partiendo la caja llena en piezas: siempre tienen solución. La racha se guarda en el navegador; a la base de datos solo va el recuento sin nombres (juego_cuenta.js). */
(function () {
  const COL = 7, FIL = 5, GUARDA = "almma_juego_camion";
  const MUEBLES = { 3: ["🪑 Silla", "💡 Lámpara", "🪞 Espejo", "📦 Mesita"], 4: ["🛋️ Sillón", "🚪 Puerta", "📺 Mueble de TV", "🗄️ Cómoda"], 5: ["🛏️ Cama", "🛋️ Sofá", "🚪 Armario", "📚 Librería"], 6: ["🛋️ Rinconera", "🛏️ Litera"] };
  const COLORES = ["#2563eb", "#c2410c", "#0f766e", "#7c3aed", "#b45309", "#be185d", "#15803d", "#475569", "#0369a1", "#a16207", "#9f1239", "#4d7c0f"];
  const dia = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  // el día anterior que cuenta para la racha: los domingos se saltan
  const anterior = f => { const d = new Date(f + "T12:00"); do d.setDate(d.getDate() - 1); while (d.getDay() === 0); return dia(d); };
  const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDA)) || {}; } catch (e) { return {}; } };
  const guardar = o => { try { localStorage.setItem(GUARDA, JSON.stringify(o)); } catch (e) {} };
  const racha = () => { const g = leer(), h = dia(); return g.ultimo && g.ultimo >= anterior(h) ? g.racha || 0 : 0; };
  const reloj = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function azar(semilla) {   // siempre la misma serie de números para la misma semilla (el camión del día es igual en todas partes)
    let a = 2166136261; for (const c of String(semilla)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // parte la caja en piezas de 3 a 6 huecos: lista de [{x,y}…]
  function generar(rnd) {
    for (;;) {
      const de = Array(COL * FIL).fill(-1), ps = [];
      const vec = i => { const x = i % COL, y = i / COL | 0; return [x > 0 && i - 1, x < COL - 1 && i + 1, y > 0 && i - COL, y < FIL - 1 && i + COL].filter(v => v !== false); };
      for (let i = 0; i < de.length; i++) {
        if (de[i] >= 0) continue;
        const p = [i], n = ps.length, t = 4 + (rnd() * 2 | 0); de[i] = n;
        while (p.length < t) { const l = [...new Set(p.flatMap(vec))].filter(v => de[v] < 0); if (!l.length) break; const v = l[rnd() * l.length | 0]; de[v] = n; p.push(v); }
        ps.push(p);
      }
      let mal = false;   // los restos de 1 o 2 huecos se juntan con una vecina
      for (const p of ps) { if (p.length > 2) continue; const v = [...new Set(p.flatMap(vec).map(k => de[k]))].map(k => ps[k]).find(q => q !== p && q.length + p.length <= 6); if (!v) { mal = true; break; } p.forEach(k => { de[k] = ps.indexOf(v); v.push(k); }); p.length = 0; }
      const r = ps.filter(p => p.length); if (mal || r.length < 7 || r.length > 9) continue;
      return r.map(p => p.map(i => ({ x: i % COL, y: i / COL | 0 })));
    }
  }

  let J = null, ventana = null, tic = null, elegida = null;
  function nuevo(semilla, delDia) {
    const rnd = azar(semilla), partes = generar(rnd), giro = rnd() * COLORES.length | 0, usados = {};
    const piezas = partes.map((cs, i) => {
      const x0 = Math.min(...cs.map(c => c.x)), y0 = Math.min(...cs.map(c => c.y)), l = MUEBLES[cs.length], k = usados[cs.length] = (usados[cs.length] ?? (rnd() * l.length | 0)) + 1;
      return { id: i, cs: cs.map(c => ({ x: c.x - x0, y: c.y - y0 })).sort((a, b) => a.y - b.y || a.x - b.x), sol: { x: x0, y: y0 }, an: Math.max(...cs.map(c => c.x)) - x0 + 1, al: Math.max(...cs.map(c => c.y)) - y0 + 1, nom: l[k % l.length], col: COLORES[(i + giro) % COLORES.length], en: null, fija: false };
    });
    J = { piezas: piezas.map(p => [rnd(), p]).sort((a, b) => a[0] - b[0]).map(p => p[1]), delDia, dia: dia(), seg: 0, pistas: 0, fin: false };
    elegida = null; clearInterval(tic); tic = null; pintar();
  }
  const ocupa = (p, en) => p.cs.map(c => ({ x: c.x + en.x, y: c.y + en.y }));
  const quien = (x, y, menos) => J.piezas.find(p => p !== menos && p.en && ocupa(p, p.en).some(c => c.x === x && c.y === y));
  const cabe = (p, en) => ocupa(p, en).every(c => c.x >= 0 && c.y >= 0 && c.x < COL && c.y < FIL && !quien(c.x, c.y, p));
  const $ = s => ventana.querySelector(s);
  // dibujo de un mueble: un hueco por casilla, con borde solo por fuera
  const dibujo = p => p.cs.map((c, i) => { const h = (x, y) => p.cs.some(o => o.x === c.x + x && o.y === c.y + y), b = v => v ? "0" : "2px";
    return '<i style="grid-area:' + (c.y + 1) + "/" + (c.x + 1) + ";background:" + p.col + ";border-width:" + b(h(0, -1)) + " " + b(h(1, 0)) + " " + b(h(0, 1)) + " " + b(h(-1, 0)) + '">' + (i ? "" : p.nom.split(" ")[0]) + "</i>"; }).join("");
  const boton = p => '<button type="button" class="jc-p' + (p === elegida ? " sel" : "") + (p.fija ? " fija" : "") + '" data-p="' + p.id + '" aria-label="' + p.nom.slice(p.nom.indexOf(" ") + 1) + ", " + p.cs.length + " huecos" + (p.fija ? ", colocado con una pista" : p.en ? ", en el camión" : "") + '" title="' + p.nom.slice(p.nom.indexOf(" ") + 1) + '" style="--an:' + p.an + ";--al:" + p.al + (p.en ? ";left:calc(var(--h)*" + p.en.x + ");top:calc(var(--h)*" + p.en.y + ")" : "") + '">' + dibujo(p) + "</button>";
  function pintar(foco) {
    const fuera = J.piezas.filter(p => !p.en), r = racha();
    $("#jc_sub").textContent = J.delDia ? "El camión de hoy, " + new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "Camión de práctica";
    let casillas = ""; for (let y = 0; y < FIL; y++) for (let x = 0; x < COL; x++) casillas += '<button type="button" class="jc-c" data-x="' + x + '" data-y="' + y + '" tabindex="' + (elegida ? 0 : -1) + '" aria-label="Fila ' + (y + 1) + ", hueco " + (x + 1) + '"></button>';
    $("#jc_caja").innerHTML = casillas + J.piezas.filter(p => p.en).map(boton).join("");
    $("#jc_suelo").innerHTML = fuera.map(boton).join("");
    $("#jc_suelo").hidden = J.fin; $("#jc_camion").classList.toggle("sale", J.fin);
    $("#jc_info").innerHTML = J.fin
      ? "<b>¡Camión cargado en " + reloj(J.seg) + "!</b> " + (J.pistas ? "Con " + J.pistas + (J.pistas === 1 ? " pista." : " pistas.") : "Sin pistas.") + (J.delDia ? "<br>Llevas " + r + (r === 1 ? " día seguido." : " días seguidos.") + " Mañana habrá otro." : "")
      : fuera.length === J.piezas.length ? "Arrastra los muebles hasta llenar el camión. No se pueden girar." : "Quedan " + fuera.length + (fuera.length === 1 ? " mueble." : " muebles.") + " Toca uno del camión para sacarlo.";
    $("#jc_pista").hidden = $("#jc_vaciar").hidden = J.fin; $("#jc_otro").hidden = !J.fin && J.delDia;
    if (foco != null) { const b = $('[data-p="' + foco + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function arranca() { if (tic || J.fin) return; tic = setInterval(() => { if (!document.hidden && ventana.open) { J.seg++; $("#jc_reloj").textContent = reloj(J.seg); } }, 1000); }
  const cuenta = fin => { if (window.contarJuego) contarJuego("camion", fin); };
  function pon(p, en) {
    arranca(); if (!J.contado) { J.contado = true; cuenta(false); } p.en = en; elegida = null;
    if (J.piezas.every(q => q.en)) {
      J.fin = true; clearInterval(tic); tic = null; cuenta(true);
      if (J.delDia) { const g = leer(), h = dia(); if (g.ultimo !== h) { guardar({ ultimo: h, racha: racha() + 1, seg: J.seg }); } tarjeta(); }
    }
    pintar(p.id); if (J.fin) $("#jc_otro").focus({ preventScroll: true });
  }
  function pista() {
    const p = J.piezas.filter(q => !q.fija && !(q.en && q.en.x === q.sol.x && q.en.y === q.sol.y)).sort((a, b) => !!a.en - !!b.en || b.cs.length - a.cs.length)[0]; if (!p) return;
    ocupa(p, p.sol).forEach(c => { const q = quien(c.x, c.y, p); if (q) q.en = null; });
    J.pistas++; p.fija = true; pon(p, { ...p.sol });
  }
  // arrastrar con el ratón o el dedo; sin mover = tocar (elegir el mueble y tocar el hueco, o sacarlo del camión)
  let a = null;
  function baja(e) {
    const b = e.target.closest(".jc-p"); if (!b || e.button || J.fin || a) return;
    const p = J.piezas[J.piezas.findIndex(q => q.id === +b.dataset.p)]; if (p.fija) return;
    const r = b.getBoundingClientRect(), h = $("#jc_caja").clientWidth / COL;
    a = { p, b, id: e.pointerId, x: e.clientX, y: e.clientY, h, k: (h * p.an) / r.width, rx: e.clientX - r.left, ry: e.clientY - r.top, dedo: e.pointerType === "touch" ? h * .9 : 0, on: false };
    b.setPointerCapture(e.pointerId);
  }
  const destino = e => { const c = $("#jc_caja").getBoundingClientRect(), i = $("#jc_caja"); return { x: Math.round((e.clientX - a.rx * a.k - c.left - i.clientLeft) / a.h), y: Math.round((e.clientY - a.ry * a.k - a.dedo - c.top - i.clientTop) / a.h) }; };
  function mueve(e) {
    if (!a || e.pointerId !== a.id) return;
    if (!a.on) { if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 7) return; a.on = true; a.f = a.b.cloneNode(true); a.f.className = "jc-p vuela"; a.f.style.setProperty("--h", a.h + "px"); ventana.appendChild(a.f); a.b.style.opacity = .25; }
    a.f.style.left = e.clientX - a.rx * a.k + "px"; a.f.style.top = e.clientY - a.ry * a.k - a.dedo + "px";
    const en = destino(e), ok = cabe(a.p, en), cs = ocupa(a.p, en);
    ventana.querySelectorAll(".jc-c").forEach(c => { c.classList.toggle("si", ok && cs.some(o => o.x === +c.dataset.x && o.y === +c.dataset.y)); });
  }
  function sube(e, corta) {
    if (!a || e.pointerId !== a.id) return;
    const { p, on } = a, en = on && !corta ? destino(e) : null; if (a.f) a.f.remove(); a.b.style.opacity = ""; a = null;
    if (corta) return pintar();
    if (!on) return toca(p);
    if (cabe(p, en)) return pon(p, en);
    const r = $("#jc_caja").getBoundingClientRect(); if (p.en && (e.clientY > r.bottom || e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)) p.en = null;   // soltado fuera = se saca
    pintar();
  }
  function toca(p) { if (p.fija || J.fin) return; if (p.en) { p.en = null; elegida = null; } else elegida = elegida === p ? null : p; pintar(p.id); }
  function tocaHueco(c) {
    const p = elegida; if (!p) return;
    // la casilla tocada puede ser cualquiera del mueble: se busca la primera forma en que cabe
    const x = +c.dataset.x, y = +c.dataset.y, en = p.cs.map(o => ({ x: x - o.x, y: y - o.y })).find(o => cabe(p, o));
    if (en) pon(p, en); else $("#jc_info").textContent = "Ahí no cabe. Prueba en otro hueco.";
  }

  function crear() {
    const st = document.createElement("style");
    st.textContent = `
header #jc_tarj{display:flex;align-items:center;gap:10px;padding:5px 14px 5px 10px;border:1px solid #bfdbfe;border-radius:10px;background:#eff6ff;color:#1f2430;font:inherit;line-height:1.25;text-align:left;cursor:pointer;}
header #jc_tarj:hover{border-color:#2563eb;} #jc_tarj .e{font-size:24px;line-height:1;} header #jc_tarj b{display:block;white-space:nowrap;font-size:14.5px;color:#1e3a8a;} header #jc_tarj span span{display:block;font-size:12.5px;color:#475569;}
@media (max-width:700px){header #jc_tarj{gap:7px;padding:7px 10px;} header #jc_tarj .e{font-size:19px;} header #jc_tarj span span{display:none;}}
#jc{--h:min(56px,calc((100vw - 98px)/7));width:min(540px,calc(100vw - 16px));max-width:none;max-height:calc(100dvh - 16px);border:0;border-radius:16px;padding:18px;background:#fff;color:#1f2430;font-family:inherit;overflow-x:hidden;}
#jc::backdrop{background:rgba(15,23,42,.6);} #jc [hidden]{display:none!important;}
#jc .cab{display:flex;align-items:flex-start;gap:10px;} #jc h2{margin:0;font-size:22px;flex:1;} #jc h2 small{display:block;font-size:14px;font-weight:500;color:#475569;} #jc_reloj{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;padding-top:5px;}
#jc .b{border:1px solid #cbd5e1;background:#fff;color:#1f2430;border-radius:9px;padding:9px 14px;font:600 15px/1.2 inherit;font-family:inherit;cursor:pointer;} #jc .b.pr{background:#2563eb;border-color:#2563eb;color:#fff;}
#jc_info{min-height:44px;margin:12px 0 10px;font-size:15px;line-height:1.45;} #jc_info b{font-size:18px;}
#jc_camion{display:flex;align-items:flex-end;padding-bottom:16px;position:relative;width:max-content;margin:0 auto;}
#jc_caja{position:relative;display:grid;grid-template-columns:repeat(${COL},var(--h));grid-auto-rows:var(--h);box-sizing:content-box;border:4px solid #1e3a8a;border-radius:6px 0 0 6px;background:#f8fafc;}
.jc-c{border:0;border-right:1px solid #dbe3ee;border-bottom:1px solid #dbe3ee;background:none;padding:0;cursor:default;} .jc-c.si{background:#bbf7d0;} #jc.elige .jc-c{cursor:pointer;}
#jc_cabina{flex:none;width:34px;height:calc(var(--h)*2.6);background:#1e3a8a;border-radius:0 14px 4px 0;position:relative;} #jc_cabina::before{content:"";position:absolute;top:10px;right:5px;width:17px;height:38%;background:#bfdbfe;border-radius:2px 8px 2px 2px;}
.jc-r{position:absolute;bottom:0;width:32px;height:32px;border-radius:50%;background:#1f2430;border:8px solid #1f2430;box-shadow:inset 0 0 0 10px #cbd5e1;}
.jc-p{display:grid;grid-template-columns:repeat(var(--an),var(--h));grid-template-rows:repeat(var(--al),var(--h));width:calc(var(--h)*var(--an));height:calc(var(--h)*var(--al));border:0;padding:0;background:none;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}
.jc-p i{border:0 solid rgba(255,255,255,.75);display:grid;place-items:center;font-style:normal;font-size:calc(var(--h)*.5);line-height:1;pointer-events:auto;cursor:grab;}
#jc_caja .jc-p{position:absolute;} .jc-p.fija i{cursor:default;opacity:.8;} .jc-p.vuela{position:fixed;z-index:5;margin:0;} .jc-p.vuela i{pointer-events:none;opacity:.9;}
#jc_suelo{--h:min(30px,calc((100vw - 92px)/11));display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:center;min-height:120px;padding:12px;margin-top:12px;background:#f1f5f9;border-radius:10px;}
#jc_suelo .jc-p{pointer-events:auto;} .jc-p.sel{outline:3px solid #f59e0b;outline-offset:4px;border-radius:3px;} .jc-p:focus-visible,.jc-c:focus-visible{outline:3px solid #f59e0b;outline-offset:1px;z-index:2;}
#jc .jc-pie{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}
@media (prefers-reduced-motion:no-preference){#jc_camion.sale{animation:jc_sale 1.6s ease-in .5s 1 both;} @keyframes jc_sale{0%{transform:none}70%{transform:translateX(120vw)}70.01%{transform:translateX(-120vw)}100%{transform:none}}}`;
    document.head.appendChild(st);
    ventana = document.createElement("dialog"); ventana.id = "jc"; ventana.setAttribute("aria-labelledby", "jc_tit");
    ventana.innerHTML = '<div class="cab"><h2 id="jc_tit">Carga el camión<small id="jc_sub"></small></h2><span id="jc_reloj" aria-label="Tiempo">0:00</span><button type="button" class="b" id="jc_x" aria-label="Cerrar el juego">✕</button></div>' +
      '<div id="jc_info" aria-live="polite"></div><div id="jc_camion"><div id="jc_caja"></div><div id="jc_cabina"></div><span class="jc-r" style="left:34px"></span><span class="jc-r" style="right:30px"></span></div><div id="jc_suelo"></div>' +
      '<div class="jc-pie"><button type="button" class="b pr" id="jc_otro">Cargar otro camión</button><button type="button" class="b" id="jc_pista">Dame una pista</button><button type="button" class="b" id="jc_vaciar">Vaciar el camión</button></div>';
    document.body.appendChild(ventana);
    $("#jc_x").onclick = () => ventana.close(); $("#jc_pista").onclick = pista;
    $("#jc_vaciar").onclick = () => { J.piezas.forEach(p => { if (!p.fija) p.en = null; }); elegida = null; pintar(); };
    $("#jc_otro").onclick = () => { nuevo("libre" + Date.now() + Math.random(), false); $("#jc_reloj").textContent = "0:00"; };
    ventana.addEventListener("pointerdown", baja); ventana.addEventListener("pointermove", mueve); ventana.addEventListener("pointerup", e => sube(e)); ventana.addEventListener("pointercancel", e => sube(e, true));
    ventana.addEventListener("click", e => { const c = e.target.closest(".jc-c"), b = e.target.closest(".jc-p"); if (c) tocaHueco(c); else if (b && e.detail === 0) toca(J.piezas.find(p => p.id === +b.dataset.p)); });
    ventana.addEventListener("dragstart", e => e.preventDefault());
  }
  function abrir() {
    if (!ventana) crear();
    if (!J || J.dia !== dia()) { const queda = leer().ultimo !== dia(); nuevo(queda ? "camion" + dia() : "libre" + Date.now(), queda); $("#jc_reloj").textContent = "0:00"; }
    ventana.showModal();
  }
  function tarjeta() {
    const t = document.getElementById("jc_tarj"); if (!t) return; const r = racha(), hecho = leer().ultimo === dia();
    t.innerHTML = t.dataset.corto ? '<span class="e" aria-hidden="true">🚚</span> Juego' : '<span class="e" aria-hidden="true">🚚</span><span><b>Carga el camión</b><span>' + (hecho ? "Hoy ya está cargado" : "¿Un rato libre? Juega") + (r ? " · " + r + (r === 1 ? " día" : " días seguidos") : "") + "</span></span>";
    t.title = "Carga el camión: " + (hecho ? "el de hoy ya está cargado (" + reloj(leer().seg || 0) + "), puedes practicar con otros" : "coloca los muebles del camión de hoy");
  }
  // pone el botón delante de «antesDe». La llaman inicio.html (solo las cuentas de tienda) y mi-dia.html (corto: solo «🚚 Juego», para el móvil)
  window.montarJuego = function (antesDe, corto) {
    if (document.getElementById("jc_tarj")) return;
    const t = document.createElement("button"); t.type = "button"; t.id = "jc_tarj"; if (corto) t.dataset.corto = "1"; t.onclick = abrir; antesDe.before(t);
    if (!ventana) crear(); tarjeta();
  };
})();
