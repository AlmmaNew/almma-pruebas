/* 🔗 Van juntas (SQL 262): dos o más órdenes del mismo cliente que viajan en el mismo montaje.
   Cada una conserva su número, su cobro y su factura; el día, la hora y los montadores los iguala la base de datos.
   Lo usan pedidos.html (ficha), planificar.html y agenda.html. En las listas, las que van juntas salen en UNA fila: la «cabeza» lleva en o.con
   a las demás; la cabeza es la que tiene la cita y, si ninguna la tiene, la primera de la lista. */
const Juntas = {
  client: null, grupos: {}, posibles: {}, cabeza: {}, alCambiar: null,
  esc: t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
  dia: f => new Date(String(f).slice(0, 10) + "T12:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }),
  EST: { en_proceso: "falta recibirla", recepcionado_parcial: "recibida en parte", recepcionado_total: "recibida", agendado: "con día puesto", incidencia: "incidencia" },

  // norma(r) = cómo convierte la pantalla una orden; tiene que dejar n («aaaa/n») y viaje
  async cargar(client, select, norma) {
    this.client = client; this.grupos = {}; this.posibles = {}; this.cabeza = {};
    try {
      const [m, p] = await Promise.all([
        client.from("ordenes").select(select).not("viaje", "is", null).is("fecha_montaje", null).is("cierre_motivo", null).neq("estado", "completado").order("anyo").order("orden"),
        client.rpc("posibles_juntas")]);
      if (m.error) throw m.error; if (p.error) throw p.error;
      m.data.forEach(r => (this.grupos[r.viaje] ||= []).push(norma(r)));
      Object.keys(this.grupos).forEach(v => { if (this.grupos[v].length < 2) delete this.grupos[v]; });
      p.data.forEach(x => (this.posibles[x.anyo + "/" + x.orden] ||= []).push(x));
    } catch (e) { console.warn("van juntas:", e.message); }
  },
  grupo(o) { const g = o.viaje && this.grupos[o.viaje]; return g && g.some(m => m.n === o.n) ? g : null; },   // null = va sola o ya está montada
  completar(o, juntar) {
    const g = !o.con && this.grupo(o);
    if (g) { o.con = g.filter(m => m.n !== o.n); juntar(o, o.con); o.con.forEach(m => this.cabeza[m.n] = o); }
    return o;
  },
  // deja una sola fila por viaje. conCita(n) = esa orden tiene la cita; va(n) = se puede enseñar (no está quitada de la lista)
  plegar(lista, conCita, juntar, va = () => true) {
    const cab = {};
    return lista.filter(o => {
      const g = this.grupo(o); if (!g) return true;
      const c = cab[o.viaje] ||= g.find(m => conCita(m.n)) || lista.find(x => x.viaje === o.viaje && va(x.n) && this.grupo(x)) || o;
      if (c.n !== o.n) return false;
      this.completar(o, juntar); return true;
    });
  },
  numeros: o => (o.con || []).map(m => m.n),
  // lo que hay que saber antes de dar día: a la otra le falta mercancía, o hay otra orden del cliente sin decidir
  avisos(o) {
    return (o.con || []).filter(m => !m.todoRec).map(m => "📦 Va con la " + m.n + ", y a esa le falta mercancía por recibir.")
      .concat((this.posibles[o.n] || []).map(p => "🔗 Este cliente tiene otra orden, la " + p.anyo2 + "/" + p.orden2 + (p.dia2 ? " (el " + this.dia(p.dia2) + ")" : p.falta2 ? " (falta mercancía)" : "") + ", y no está dicho si van juntas."));
  },
  enlace(n) { const [a, o] = n.split("/"); return `<a href="pedidos.html?anyo=${a}&orden=${o}" target="_blank">${n}</a>`; },
  duda(n, p) {
    const n2 = p.anyo2 + "/" + p.orden2, st = p.dia2 ? "para el " + this.dia(p.dia2) : this.EST[p.estado2] || p.estado2;
    return `<div class="jun duda">🔗 <b>Este cliente tiene otra orden:</b> ${this.enlace(n2)} · ${this.esc(st)}${p.falta2 && p.estado2 !== "en_proceso" ? ` · faltan ${p.falta2} por recibir` : ""}${p.que2 ? `<br><small>${this.esc(p.que2)}</small>` : ""}
      <div class="jun-b"><button type="button" data-jun="unir" data-n="${n}" data-n2="${n2}">Sí, van juntas</button><button type="button" class="no" data-jun="no" data-n="${n}" data-n2="${n2}">No, por separado</button></div></div>`;
  },
  etiqueta(o, ficha) {   // en la ficha, «Separar» saca la orden que se está viendo
    const con = o.con || [], falta = con.filter(m => !m.todoRec);
    return (con.length ? `<div class="jun">🔗 <b>Va junta con la ${con.map(m => this.enlace(m.n)).join(" y la ")}</b>: mismo viaje.${falta.length ? ` <b class="jf">📦 Falta mercancía en la ${falta.map(m => m.n).join(", ")}</b>` : ""} <button type="button" class="sep" data-jun="separar" data-n="${ficha ? o.n : con[con.length - 1].n}" data-n2="${o.n}">Separar</button></div>` : "")
      + (this.posibles[o.n] || []).map(p => this.duda(o.n, p)).join("");
  },
  preguntar(titulo, html, botones) {   // → el valor del botón, o null
    return new Promise(res => {
      const d = document.createElement("dialog"); d.className = "jun-d emergente";
      d.innerHTML = `<h3>${titulo}</h3>${html}<div class="jun-b">${botones.map(([v, t], i) => `<button type="button" data-v="${this.esc(v)}"${i ? "" : ' class="pri"'}>${t}</button>`).join("")}<button type="button" class="no" data-v="">Cancelar</button></div>`;
      d.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) { d.returnValue = b.dataset.v; d.close(); } });
      d.addEventListener("close", () => { d.remove(); res(d.returnValue || null); });
      document.body.appendChild(d); d.showModal();
    });
  },
  async hazlo(fn) { const { error } = await fn; if (error) throw error; },
  partes: n => n.split("/").map(Number),
  async unir(n, n2) {
    const [a, o] = this.partes(n), [a2, o2] = this.partes(n2), leer = (x, y) => this.client.from("ordenes").select("nombre_cli, fecha_prev_montaje, horamont, tiendas(nombre, nombre_comercial), linorden(tipolinea, recibido, recibido_at)").eq("anyo", x).eq("orden", y).maybeSingle();
    const [r1, r2] = await Promise.all([leer(a, o), leer(a2, o2)]); if (r1.error || r2.error) throw r1.error || r2.error;
    if (!r1.data || !r2.data) throw new Error("La orden " + (r1.data ? n2 : n) + " no existe");
    const falta = r => (r.linorden || []).some(l => l.tipolinea === 1 && !l.recibido_at && l.recibido !== "S");
    const fila = (x, r) => `<li><b>${x}</b> · ${this.esc(r.nombre_cli)} · ${r.fecha_prev_montaje ? "el " + this.dia(r.fecha_prev_montaje) + (r.horamont ? ", " + this.esc(r.horamont) : "") : "sin día"}${falta(r) ? " · <b class=\"jf\">📦 le falta mercancía</b>" : ""}</li>`;
    const una = [[n, r1.data], [n2, r2.data]].filter(x => x[1].fecha_prev_montaje), mismoN = this.esc(r1.data.nombre_cli || "").trim().toLowerCase() === this.esc(r2.data.nombre_cli || "").trim().toLowerCase();
    const v = await this.preguntar("🔗 ¿Van juntas?", `<ul>${fila(n, r1.data)}${fila(n2, r2.data)}</ul>${mismoN ? "" : '<p class="jf"><b>⚠ El nombre del cliente no es el mismo. Compruébalo.</b></p>'}<p>Tendrán siempre el mismo día, hora y montadores. Cada una conserva su número, su cobro y su factura.</p>${una.length === 1 ? `<p>La otra coge el día de la <b>${una[0][0]}</b>. Al cliente no se le envía nada.</p>` : ""}`, [["si", "Sí, van juntas"]]);
    if (!v) return false;
    const p = { p_anyo: a, p_orden: o, p_anyo2: a2, p_orden2: o2 }, r = await this.client.rpc("unir_ordenes", p);
    if (r.error && /DIAS_DISTINTOS/.test(r.error.message)) {
      const cita = async (x, y, d) => { if (d.fecha_prev_montaje) return this.dia(d.fecha_prev_montaje) + (d.horamont ? ", " + d.horamont : "");
        const { data } = await this.client.from("citas_montaje").select("fecha_hora, hora").eq("anyo", x).eq("orden", y).in("estado", ["propuesta", "avisada"]).limit(1); return data && data[0] ? this.dia(data[0].fecha_hora) + ", " + data[0].hora + " (propuesto)" : "su día"; };
      const [d1, d2] = await Promise.all([cita(a, o, r1.data), cita(a2, o2, r2.data)]);
      const m = await this.preguntar("Las dos tienen día. ¿Cuál vale?", "<p>La otra cambia a ese día. Si su cliente ya estaba avisado, habrá que decírselo.</p>", [[n, this.esc("El de la " + n + ": " + d1)], [n2, this.esc("El de la " + n2 + ": " + d2)]]);
      if (!m) return false;
      await this.hazlo(this.client.rpc("unir_ordenes", { ...p, p_manda: m }));
    } else if (r.error) throw r.error;
    return true;
  },
  async pulsado(b) {
    const { jun, n, n2 } = b.dataset, [a, o] = this.partes(n), [a2, o2] = n2 ? this.partes(n2) : [];
    b.disabled = true;
    try {
      let hecho = true;
      if (jun === "unir") hecho = await this.unir(n, n2);
      else if (jun === "no") await this.hazlo(this.client.from("viajes_descartes").upsert({ anyo: a, orden: o, anyo2: a2, orden2: o2 }));
      else if (jun === "separar") {
        hecho = await this.preguntar("¿Separar la " + n + "?", "<p>Deja de ir en el mismo viaje. Las dos conservan el día que tengan ahora; a partir de aquí, cambiar una no cambia la otra.</p>", [["si", "Sí, separarla"]]);
        if (hecho) await this.hazlo(this.client.rpc("separar_orden", { p_anyo: a, p_orden: o }));
      } else if (jun === "otra") {
        const x = (b.parentNode.querySelector("input").value || "").trim().match(/^(?:(\d{4})\s*\/\s*)?(\d{1,6})$/);
        if (!x) throw new Error("Escribe el número de la otra orden, por ejemplo 2026/3223");
        hecho = await this.unir(n, (x[1] || a) + "/" + Number(x[2]));
      }
      if (hecho && this.alCambiar) await this.alCambiar(jun);
    } catch (e) { alert("No se ha podido: " + (e.message || e)); }
    b.disabled = false;
  },
  // en la ficha de la orden: con cuál va, si hay otra del mismo cliente y, en Montaje, unirla con otra a mano
  async ficha(client, o, caja, mano, sigue) {
    this.client = client; caja.innerHTML = mano.innerHTML = "";
    if (o.fecha_montaje || o.cierre_motivo || o.estado === "completado") return;
    const n = o.anyo + "/" + o.orden;
    const [m, p] = await Promise.all([
      o.viaje ? client.from("ordenes").select("anyo, orden, viaje, linorden(tipolinea, recibido, recibido_at)").eq("viaje", o.viaje).is("fecha_montaje", null).is("cierre_motivo", null).order("anyo").order("orden") : { data: [] },
      client.rpc("posibles_juntas", { p_anyo: o.anyo, p_orden: o.orden })]);
    if (m.error || p.error || !sigue()) return;
    const con = m.data.map(r => ({ n: r.anyo + "/" + r.orden, todoRec: (r.linorden || []).every(l => l.tipolinea !== 1 || l.recibido_at || l.recibido === "S") })).filter(x => x.n !== n);
    this.posibles[n] = p.data;
    caja.innerHTML = this.etiqueta({ n, con }, true);
    mano.innerHTML = `<div class="jun mano">🔗 <b>Unir con otra orden</b> del mismo cliente, para que vayan en el mismo viaje: <input type="text" placeholder="${o.anyo}/…" size="10" aria-label="Número de la otra orden"> <button type="button" data-jun="otra" data-n="${n}">Unir</button></div>`;
  },
};
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-jun]"); if (b) { e.stopPropagation(); e.preventDefault(); Juntas.pulsado(b); } }, true);
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest(".jun")) e.stopPropagation(); }, true);   // en la Agenda, la tarjeta se arrastra
document.head.insertAdjacentHTML("beforeend", `<style>
.jun{background:#eef6fb;border:1px solid #b9d7ea;border-left:5px solid #1666a3;border-radius:8px;padding:7px 10px;margin:6px 0;font-size:13.5px;line-height:1.4;color:#231219;text-align:left}
.jun.duda{background:#fff7e0;border-color:#ecd9a0;border-left-color:#c98a00}.jun.mano{background:#fbf7ee;border-color:#dcc8a6;border-left-color:#dcc8a6}
.jun b,.jun small{display:inline;font-size:inherit;margin:0}.alb .jun{margin:0 14px 12px}
.jun small{font-size:12.5px;color:#4b5563}.jun a{color:#104f80;font-weight:700}.jf{color:#a11a1a}
.jun button,.jun-d button{font:inherit;font-weight:700;border-radius:8px;border:1px solid #1666a3;background:#1666a3;color:#fff;padding:6px 12px;cursor:pointer;width:auto;min-height:0;margin:0}
.jun button.no,.jun-d button.no,.jun button.sep{background:#fff;color:#104f80}.jun button.sep{padding:2px 9px;font-weight:400}
.jun-b{display:flex;gap:8px;flex-wrap:wrap;margin-top:7px}.jun input{font:inherit;padding:5px 8px;border:1px solid #b8a9b0;border-radius:7px;width:auto}
.jun-d{border:0;border-radius:14px;padding:20px 22px;max-width:520px;width:calc(100% - 32px);font-size:15.5px;line-height:1.45;color:#231219;box-shadow:0 20px 60px rgba(0,0,0,.35)}.jun-d::backdrop{background:rgba(35,18,25,.55)}
.jun-d h3{margin:0 0 8px;font-size:20px}.jun-d ul{padding-left:20px;margin:8px 0}.jun-d .jun-b{margin-top:14px}
</style>`);
