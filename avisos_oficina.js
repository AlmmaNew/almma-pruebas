// ALMMA · avisos_oficina.js (20-12-2026, petición de Arturo: «todos en la campana y diseminados por ahí no son legibles»)
// BANDEJA DE AVISOS de la oficina, separada por tipos. Cada tipo tiene su botón con su color y su número, y su propia lista.
//  - En Inicio y en Órdenes (páginas con <div id="avisos_oficina">) sale la fila de botones a la vista.
//  - En las demás pantallas de la oficina, un botón 🔔 en la barra de arriba abre la misma bandeja.
// Sustituye en la oficina a la campana redonda y a los cuatro recuadros sueltos de pedidos.html. Las tiendas siguen con campana.js.
// Sin SQL: lee avisos, avisos_cambios_tienda, mensajes_orden, entregas_24_48, reservas_fecha_oficina(), servicios_orden y citas_montaje.
// Si una de esas consultas falla, su tipo sale con «⚠» y lo dice en la lista (no se enseña un 0 falso).
// Otras pantallas pueden llamar a refrescarAvisos() después de guardar algo.
(function () {
  if (window.top !== window) return;
  const TIPOS = [
    { id: "incid", ico: "⚠️", t: "Incidencias", c: "#dc2626", d: "Incidencias que abre, acepta o cambia una tienda." },
    { id: "chat", ico: "💬", t: "Mensajes", c: "#2563eb", d: "Mensajes de las tiendas sin leer. Se quitan solos al leerlos en la orden." },
    { id: "urg", ico: "🚚", t: "Urgentes y reservas", c: "#7c3aed", d: "Entregas en 24–48 h y reservas de fecha." },
    { id: "cambios", ico: "✏️", t: "Cambios y archivos", c: "#c2410c", d: "Cambios en órdenes agendadas, importes o tienda, y archivos que suben las tiendas." },
    { id: "listas", ico: "📦", t: "Completas y por agendar", c: "#15803d", d: "Ha llegado toda la mercancía, o la tienda dice que ya se puede agendar." },
    { id: "cli", ico: "🙋", t: "Clientes", c: "#0f766e", d: "Respuestas a la cita del montaje y valoraciones bajas." },
    { id: "serv", ico: "🔧", t: "Servicios del montador", c: "#a16207", d: "Lo que el montador ha hecho de más. Se quitan solos al abrir la orden." },
  ];
  const CADA = 90000;
  let cli, yo = null, listas = {}, fallos = {}, fichas = {}, abierto = null, filtro = "", cargado = false, turno = 0;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fh = d => d ? new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const dia = d => d ? new Date(String(d).length === 10 ? d + "T12:00" : d).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }) : "";
  const clave = x => x.anyo + "/" + x.orden;
  // lo que cuenta en el número: lo que pide hacer o mirar algo (lo que solo está «en marcha» se ve en la lista, pero no suma)
  const pendientes = id => (listas[id] || []).filter(f => !f.enMarcha);
  const numero = id => fallos[id] && !pendientes(id).length ? "⚠" : pendientes(id).length;

  async function ok(p) { const r = await p; if (r.error) throw r.error; return r.data || []; }
  // junta en una sola ficha todo lo de la misma orden: [{anyo, orden, textos:[{t, f, rojo}], ids:{…}}]
  function agrupar() {
    const m = new Map();
    return {
      pon(x, texto, fecha, extra) {
        const k = clave(x); if (!m.has(k)) m.set(k, { anyo: x.anyo, orden: x.orden, textos: [], ids: { avisos: [], cambios: [], serv: [], citas: [] }, fecha: "", enMarcha: true });
        const f = m.get(k), e = extra || {};
        const igual = texto && f.textos.find(z => z.t === texto);
        if (igual) { if ((fecha || "") > (igual.f || "")) igual.f = fecha; } else if (texto) f.textos.push({ t: texto, f: fecha, rojo: e.rojo });
        if (e.id) f.ids[e.id[0]].push(e.id[1]);
        if (!e.enMarcha) f.enMarcha = false;
        if (e.rojo) f.rojo = true;
        if (e.responder) f.responder = true;
        if (e.enlace) f.enlace = e.enlace;
        if ((fecha || "") > f.fecha) f.fecha = fecha;
        return f;
      },
      lista: () => [...m.values()].sort((a, b) => (!!b.responder - !!a.responder) || (a.enMarcha - b.enMarcha) || (!!b.rojo - !!a.rojo) || (b.fecha > a.fecha ? 1 : -1))
    };
  }

  async function equipos(pares) {   // {"aaaa/n": "Equipo 1 (Luis / Pepe)"}
    const out = {}; if (!pares.length) return out;
    const [om, mo, eq] = await Promise.all([
      ok(cli.from("ordenes_montadores").select("anyo, orden, montador_id").in("anyo", [...new Set(pares.map(p => p.anyo))]).in("orden", [...new Set(pares.map(p => p.orden))])),
      ok(cli.from("montadores").select("id, nombre")), ok(cli.from("equipos_montaje").select("nombre, montadores"))]);
    const nom = {}, por = {}; mo.forEach(m => nom[m.id] = m.nombre);
    om.forEach(r => (por[clave(r)] ||= []).push(r.montador_id));
    Object.entries(por).forEach(([k, ids]) => {
      const s = [...ids].sort().join(","), e = eq.find(x => [...(x.montadores || [])].sort().join(",") === s), gente = ids.map(i => nom[i] || "?").join(" / ");
      out[k] = e ? e.nombre + " (" + gente + ")" : gente;
    });
    return out;
  }

  async function cargar() {
    const mio = ++turno, L = {}, F = {};
    // cada tipo depende de sus consultas: si una falla, solo se marca ese tipo
    const pAvisos = ok(cli.from("avisos").select("id, tipo, anyo, orden, texto, creado_en").eq("para", "staff").is("atendido_en", null).order("creado_en", { ascending: false }).limit(500));
    const pCambios = ok(cli.from("avisos_cambios_tienda").select("id, anyo, orden, detalle, quien, creado_at, fecha_prev_montaje, horamont").eq("visto", false).order("creado_at", { ascending: false }).limit(500));
    const de = async (id, hacer) => { const g = agrupar(); try { await hacer(g); } catch (e) { F[id] = e.message || String(e); console.warn("avisos " + id + ":", F[id]); } L[id] = g.lista(); };
    const ponAvisos = (g, lista, tipos) => lista.filter(a => tipos.includes(a.tipo)).forEach(a => g.pon(a, a.texto, a.creado_en, { id: ["avisos", a.id] }));
    const ponCambio = (g, x) => {
      const cita = x.fecha_prev_montaje ? " · cita que tenía: " + dia(x.fecha_prev_montaje) + (x.horamont ? " " + x.horamont : "") : "";
      g.pon(x, x.detalle + (x.quien || cita ? "\n" + (x.quien ? "👤 " + x.quien : "") + cita : ""), x.creado_at, { id: ["cambios", x.id] });
    };
    const esIncid = x => /^Incidencia/i.test(x.detalle || "");
    await Promise.all([
      de("incid", async g => (await pCambios).filter(esIncid).forEach(x => ponCambio(g, x))),
      de("cambios", async g => { const [a, c] = await Promise.all([pAvisos, pCambios]); c.filter(x => !esIncid(x)).forEach(x => ponCambio(g, x));
        // cualquier tipo de aviso nuevo que no esté repartido en otra lista sale aquí, para que no se pierda
        const otros = ["orden_completa", "listo_agendar", "entrega_24_48", "reserva_fecha", "valoracion_baja"];
        a.filter(x => !otros.includes(x.tipo)).forEach(x => g.pon(x, (x.tipo === "archivo" ? "📎 " : "") + x.texto, x.creado_en, { id: ["avisos", x.id] })); }),
      de("listas", async g => ponAvisos(g, await pAvisos, ["orden_completa", "listo_agendar"])),
      de("chat", async g => (await ok(cli.from("mensajes_orden").select("anyo, orden, autor_nombre, texto, creado_en").is("leido_en", null).neq("autor_tipo", "almma").order("creado_en").limit(500)))
        .forEach(m => g.pon(m, (m.autor_nombre ? m.autor_nombre + ": " : "") + "«" + m.texto + "»", m.creado_en))),
      de("urg", async g => {
        const [a, ent, res] = await Promise.all([pAvisos,
          ok(cli.from("entregas_24_48").select("anyo, orden, estado, limite_hasta, plazo_horas, solicitada_at, solicitada_quien, respondida_at, enviada_at, propuesta_at, ordenes(fecha_montaje)").in("estado", ["solicitada", "propuesta", "aceptada", "confirmada"])),
          ok(cli.rpc("reservas_fecha_oficina"))]);
        const hora = Date.now(), FR = { manana: "por la mañana", tarde: "por la tarde" };
        ent.filter(e => !(e.ordenes && e.ordenes.fecha_montaje)).forEach(e => {
          const q = "🚚 Entrega urgente" + (e.plazo_horas ? " en " + e.plazo_horas + " h" : "");
          if (e.estado === "solicitada") g.pon(e, q + ": " + (e.solicitada_quien || "la tienda") + " la pide. Responde sí o no.", e.solicitada_at, { responder: true, rojo: true });
          else if (e.estado === "propuesta") { const env = e.enviada_at || (e.solicitada_at && e.respondida_at);
            g.pon(e, q + (env ? ": esperando respuesta de la tienda." : ": falta enviar la condición a la tienda."), env || e.propuesta_at, { enMarcha: !!env }); }
          else if (e.estado === "aceptada") g.pon(e, q + ": la tienda la acepta. Falta confirmársela.", e.propuesta_at, {});
          else { const tarde = new Date(e.limite_hasta) < hora; g.pon(e, q + (tarde ? ": ⛔ FUERA DE PLAZO, era hasta el " : " confirmada: montar antes del ") + fh(e.limite_hasta), null, { rojo: tarde, enMarcha: !tarde }); }
        });
        res.filter(r => ["solicitada", "reservada"].includes(r.estado) && !r.fecha_montaje).forEach(r => {
          const q = "📅 Reserva del " + dia(r.fecha) + " " + (FR[r.franja] || "(mañana o tarde)") + (r.equipo ? " · " + r.equipo : "");
          if (r.estado === "solicitada") g.pon(r, q + ": " + (r.solicitada_quien || "la tienda") + " la pide. Responde sí o no.", r.solicitada_at, { responder: true, rojo: true });
          else if (r.aviso) g.pon(r, q + ": falta mercancía y es mañana o antes. Cobra o mueve la fecha.", r.reservada_at, { rojo: true });
          else g.pon(r, q + (r.falta_mercancia ? ": aún falta mercancía." : ": mercancía en el almacén."), r.reservada_at, { enMarcha: true });
        });
        // los avisos de texto, menos las solicitudes: si siguen sin responder ya salen arriba, y si se respondieron o anularon ya no hay que hacer nada
        a.filter(x => (x.tipo === "entrega_24_48" || x.tipo === "reserva_fecha") && !/ (solicita la ENTREGA|pide (la )?(reserva|RESERVA))/.test(x.texto)).forEach(x => g.pon(x, x.texto, x.creado_en, { id: ["avisos", x.id] }));
      }),
      de("cli", async g => {
        const [a, ci] = await Promise.all([pAvisos, ok(cli.from("citas_montaje").select("id, anyo, orden, fecha_hora, estado, intento_anular_at, respuesta_cliente, respuesta_at, respuesta_preferencia, respuesta_comentario, nota_cliente, nota_cliente_at").eq("respuesta_nueva", true).neq("estado", "cancelada"))]);
        ci.forEach(c => {
          const e = { id: ["citas", c.id], enlace: "planificar.html?respuestas=1" }, cu = " (cita del " + dia(c.fecha_hora) + ")"; let algo = false;
          const p = (t, f, r) => { algo = true; g.pon(c, t, f, { ...e, id: g.puesta === c.id ? null : e.id, rojo: r }); g.puesta = c.id; };
          if (c.intento_anular_at) p("🚫 Ha intentado anular o cambiar la cita" + cu, c.intento_anular_at, true);
          if (c.respuesta_cliente === "no") p("📆 No le va bien" + cu + (c.respuesta_preferencia ? ". Prefiere: " + c.respuesta_preferencia : "") + (c.respuesta_comentario ? "\n«" + c.respuesta_comentario + "»" : ""), c.respuesta_at, true);
          if (c.respuesta_cliente === "si") p("✅ Le va bien" + cu, c.respuesta_at);
          if (c.nota_cliente) p("💬 «" + c.nota_cliente + "»", c.nota_cliente_at);
          if (!algo) p("Ha contestado" + cu, c.respuesta_at);
        });
        a.filter(x => x.tipo === "valoracion_baja").forEach(x => g.pon(x, "⭐ " + x.texto, x.creado_en, { id: ["avisos", x.id], rojo: true }));
      }),
      de("serv", async g => {
        const s = await ok(cli.from("servicios_orden").select("id, anyo, orden, concepto, cantidad, descripcion, creado_en").eq("revisado", false).order("creado_en").limit(500));
        const eq = await equipos(s).catch(() => ({}));
        s.forEach(x => { const f = g.pon(x, (x.concepto === "Recogida" ? "Recogida: " + (x.descripcion || "Otros") : x.concepto === "Otros" || !x.concepto ? (x.descripcion || "Otros") : x.concepto) + " × " + (x.cantidad == null ? 1 : x.cantidad), x.creado_en, { id: ["serv", x.id] });
          f.equipo = eq[clave(x)] || "sin equipo"; });
      }),
    ]);
    // cliente, tienda y población de cada orden
    const faltan = new Map(); Object.values(L).flat().forEach(f => { if (!fichas[clave(f)]) (faltan.get(f.anyo) || faltan.set(f.anyo, new Set()).get(f.anyo)).add(f.orden); });
    await Promise.all([...faltan].map(async ([a, ns]) => {
      const t = [...ns];
      for (let i = 0; i < t.length; i += 200) try { (await ok(cli.from("ordenes").select("anyo, orden, nombre_cli, localidad_cli, tiendas(nombre, nombre_comercial)").eq("anyo", a).in("orden", t.slice(i, i + 200))))
        .forEach(o => fichas[clave(o)] = { cli: o.nombre_cli || "", loc: o.localidad_cli || "", tienda: (o.tiendas && (o.tiendas.nombre_comercial || o.tiendas.nombre)) || "" }); } catch (e) { console.warn("avisos, órdenes:", e.message); }
    }));
    if (mio !== turno) return;   // ha empezado otra carga más nueva
    listas = L; fallos = F; cargado = true; pintar();
  }

  /* ---------- pantalla ---------- */
  const CSS = "#avisos_oficina{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 24px 0}main #avisos_oficina{margin:0 0 18px}#avisos_oficina:empty{display:none}" +
    ".av-b{display:inline-flex!important;align-items:center;gap:7px;border:1px solid #cbd5e1!important;background:#fff!important;color:#64748b!important;border-radius:999px!important;padding:7px 13px!important;font:600 13.5px -apple-system,'Segoe UI',Arial,sans-serif!important;cursor:pointer;box-shadow:none!important;margin:0!important;width:auto!important}" +
    ".av-b b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:11px;padding:0 6px;background:#e2e8f0;color:#64748b;font-size:12.5px}" +
    ".av-b.hay{color:var(--c)!important;border-color:var(--c)!important}.av-b.hay b{background:var(--c);color:#fff}.av-b.sel{background:var(--c)!important;border-color:var(--c)!important;color:#fff!important}.av-b.sel b{background:#fff;color:var(--c)}" +
    ".av-b:hover{filter:brightness(.96)}" +
    "#av_campana{position:relative;cursor:pointer;white-space:nowrap}#av_campana b{display:none;margin-left:5px;background:#dc2626;color:#fff;border-radius:10px;padding:1px 7px;font-size:12px}#av_campana.hay b{display:inline-block}#av_campana.suelta{position:fixed;right:16px;bottom:30px;z-index:10000;border:1px solid #1e40af;background:#1e40af;color:#fff;border-radius:999px;padding:10px 14px;font-size:15px}" +
    "#av_velo{display:none;position:fixed;inset:0;z-index:2147483100;background:rgba(15,23,42,.4)}#av_velo.ver{display:block}" +
    "#av_panel{position:absolute;top:0;right:0;bottom:0;width:min(640px,100vw);background:#f8fafc;display:flex;flex-direction:column;box-shadow:-8px 0 30px rgba(0,0,0,.25);font:14px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#1e293b;text-align:left}" +
    "#av_panel .cab{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#fff}#av_panel .cab strong{flex:1;font-size:18px}" +
    "#av_panel .tipos{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px;background:#fff;border-bottom:1px solid #e2e8f0}" +
    "#av_panel .sub{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px 4px}#av_panel .sub span{flex:1 1 220px;color:#475569;font-size:13px}" +
    "#av_panel .sub select{max-width:210px;width:auto;padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13px}" +
    "#av_lista{flex:1;overflow-y:auto;padding:8px 16px 40px}#av_lista h4{margin:16px 0 4px;font-size:12.5px;text-transform:uppercase;letter-spacing:.04em;color:#64748b}" +
    ".av-f{background:#fff;border:1px solid #e2e8f0;border-left:5px solid var(--c);border-radius:10px;padding:11px 13px;margin:8px 0}.av-f.marcha{border-left-color:#cbd5e1}" +
    ".av-f .q{font-size:15.5px;font-weight:700;color:#0f172a}.av-f .s{color:#64748b;font-size:13px}.av-f .x{display:flex;gap:10px;justify-content:space-between;margin-top:7px;padding-top:7px;border-top:1px solid #f1f5f9}" +
    ".av-f .x p{margin:0;white-space:pre-line;overflow-wrap:anywhere}.av-f .x.rojo p{color:#b91c1c;font-weight:600}.av-f .x time{color:#94a3b8;font-size:12px;white-space:nowrap;flex:none}" +
    ".av-f .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}" +
    "#av_panel .bt{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;padding:7px 13px;font:600 13px -apple-system,'Segoe UI',Arial,sans-serif;cursor:pointer;text-decoration:none;margin:0;width:auto}#av_panel .bt.p{background:#2563eb;border-color:#2563eb;color:#fff}#av_panel .bt:disabled{opacity:.5}" +
    "#av_panel .vacio{text-align:center;color:#64748b;padding:44px 10px;font-size:15px}#av_panel .mal{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;padding:9px 12px;margin:8px 0}" +
    "@media(max-width:700px){#avisos_oficina{margin:10px 12px 0}.av-b{padding:6px 10px!important;font-size:13px!important}}@media print{#avisos_oficina,#av_campana,#av_velo{display:none!important}}";

  const botones = () => TIPOS.map(t => { const n = cargado ? numero(t.id) : "…"; return '<button type="button" class="av-b' + (n && n !== "…" ? " hay" : "") + (abierto === t.id ? " sel" : "") + '" style="--c:' + t.c + '" data-tipo="' + t.id + '" title="' + esc(t.d) + '">' + t.ico + " " + t.t + " <b>" + n + "</b></button>"; }).join("");

  function pintar() {
    const fila = document.getElementById("avisos_oficina"); if (fila) fila.innerHTML = botones();
    const camp = document.getElementById("av_campana");
    if (camp) { const n = TIPOS.reduce((s, t) => s + pendientes(t.id).length, 0); camp.querySelector("b").textContent = n; camp.classList.toggle("hay", !!n); }
    if (abierto) pintarPanel();
  }
  function pintarPanel() {
    const t = TIPOS.find(x => x.id === abierto), lista = listas[abierto] || [], P = document.getElementById("av_panel");
    P.style.setProperty("--c", t.c);
    P.querySelector(".tipos").innerHTML = botones();
    const tiendas = [...new Set(lista.map(f => (fichas[clave(f)] || {}).tienda).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    if (filtro && !tiendas.includes(filtro)) filtro = "";
    const ver = lista.filter(f => !filtro || (fichas[clave(f)] || {}).tienda === filtro), quitables = ver.filter(sePuedeQuitar);
    P.querySelector(".sub").innerHTML = "<span>" + t.d + "</span>" + (tiendas.length > 1 ? '<select id="av_tienda"><option value="">Todas las tiendas</option>' + tiendas.map(x => "<option" + (x === filtro ? " selected" : "") + ">" + esc(x) + "</option>").join("") + "</select>" : "") +
      (quitables.length > 1 ? '<button type="button" class="bt" data-todos="1">✔ Todos vistos</button>' : "");
    const sel = document.getElementById("av_tienda"); if (sel) sel.onchange = () => { filtro = sel.value; pintarPanel(); };
    const a = ver.filter(f => !f.enMarcha), m = ver.filter(f => f.enMarcha);
    document.getElementById("av_lista").innerHTML = (fallos[abierto] ? '<div class="mal">No se han podido cargar todos estos avisos. Vuelve a entrar en la pantalla; si sigue igual, dilo.</div>' : "") +
      (!cargado ? '<div class="vacio">Cargando…</div>' : !ver.length && !fallos[abierto] ? '<div class="vacio">✅ No hay nada pendiente aquí.</div>' : "") +
      a.map(tarjeta).join("") + (m.length ? "<h4>En marcha, sin nada que hacer ahora (" + m.length + ")</h4>" + m.map(tarjeta).join("") : "");
  }
  const sePuedeQuitar = f => Object.values(f.ids).some(l => l.length);
  // pestaña de la ficha donde se resuelve cada cosa (las incidencias y los cambios salen arriba, en cualquier pestaña)
  const pestana = f => ({ chat: "tab_chat", urg: "tab_pedido", listas: "tab_avisos_tienda", serv: "tab_montaje", cambios: f.ids.cambios.length ? "" : "tab_documentos" })[abierto] || "";
  const enlace = f => "pedidos.html?anyo=" + f.anyo + "&orden=" + f.orden + (pestana(f) ? "&tab=" + pestana(f) : "");
  function tarjeta(f) {
    const o = fichas[clave(f)] || {}, k = clave(f);
    return '<div class="av-f' + (f.enMarcha ? " marcha" : "") + '"><div class="q">' + esc(o.cli || "Orden " + k) + '</div><div class="s">Orden ' + k + (o.tienda ? " · 🏬 " + esc(o.tienda) : "") + (o.loc ? " · " + esc(o.loc) : "") + (f.equipo ? " · 👷 " + esc(f.equipo) : "") + "</div>" +
      f.textos.map(x => '<div class="x' + (x.rojo ? " rojo" : "") + '"><p>' + esc(x.t) + "</p>" + (x.f ? "<time>" + fh(x.f) + "</time>" : "") + "</div>").join("") +
      '<div class="bs"><a class="bt p" data-abrir="' + k + '" data-tab="' + pestana(f) + '" href="' + enlace(f) + '">' + (abierto === "chat" ? "💬 Leer y contestar" : "Abrir la orden") + '</a>' + (f.enlace ? '<a class="bt" href="' + f.enlace + '">💬 Respuestas de clientes</a>' : "") +
      (sePuedeQuitar(f) ? '<button type="button" class="bt" data-visto="' + k + '">✔ Visto</button>' : "") + "</div></div>";
  }
  function abrir(id) { abierto = id; filtro = ""; document.getElementById("av_velo").classList.add("ver"); pintar(); document.getElementById("av_lista").scrollTop = 0; }
  function cerrar() { abierto = null; document.getElementById("av_velo").classList.remove("ver"); pintar(); }

  // solo se quita lo que se está viendo (por su identificador): si entra algo nuevo mientras tanto, sigue saliendo
  async function quitar(fs) {
    const j = k => fs.flatMap(f => f.ids[k]), av = j("avisos"), ca = j("cambios"), se = j("serv"), ci = j("citas"), ps = [];
    if (av.length) ps.push(cli.rpc("quitar_avisos", { p_ids: av }));
    if (ca.length) ps.push(cli.from("avisos_cambios_tienda").update({ visto: true, visto_at: new Date().toISOString(), visto_por: yo }).in("id", ca));
    if (se.length) ps.push(cli.from("servicios_orden").update({ revisado: true }).in("id", se));
    ci.forEach(id => ps.push(cli.rpc("marcar_respuesta_vista", { p_id: id })));
    const mal = (await Promise.all(ps)).find(r => r.error);
    if (mal) alert("No se ha podido quitar: " + mal.error.message);
    await cargar();
  }

  function montar() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    const v = document.createElement("div"); v.id = "av_velo";
    v.innerHTML = '<div id="av_panel" role="dialog" aria-label="Avisos"><div class="cab"><strong>🔔 Avisos</strong><button type="button" class="bt" data-cerrar="1">✕ Cerrar</button></div><div class="tipos"></div><div class="sub"></div><div id="av_lista"></div></div>';
    document.body.appendChild(v);
    const fila = document.getElementById("avisos_oficina");
    if (fila) fila.addEventListener("click", e => { const b = e.target.closest("[data-tipo]"); if (b) abrir(b.dataset.tipo); });
    else {
      const b = document.createElement("button"); b.type = "button"; b.id = "av_campana"; b.className = "secondary"; b.title = "Avisos de la oficina"; b.innerHTML = "🔔 Avisos<b></b>";
      // abre el primer tipo que tenga algo
      b.onclick = () => abrir((TIPOS.find(t => pendientes(t.id).length) || TIPOS[0]).id);
      const vol = document.getElementById("btn_volver_comun"), barra = ["#toolbar", "#topbar", "header", "#menubar", ".top", "#barra"].map(s => document.querySelector(s)).find(Boolean);
      const antes = barra && barra.querySelector("button, a");
      if (vol) vol.after(b); else if (antes) antes.before(b); else { b.classList.add("suelta"); document.body.appendChild(b); }
    }
    v.addEventListener("click", async e => {
      if (e.target === v || e.target.closest("[data-cerrar]")) return cerrar();
      const t = e.target.closest("[data-tipo]"); if (t) { abierto = t.dataset.tipo; filtro = ""; pintar(); document.getElementById("av_lista").scrollTop = 0; return; }
      const a = e.target.closest("[data-abrir]");
      if (a && typeof window.irAOrden === "function" && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); const [y, n] = a.dataset.abrir.split("/").map(Number); const tab = a.dataset.tab; cerrar(); window.irAOrden(y, n, tab); return; }
      const vi = e.target.closest("[data-visto]"), todos = e.target.closest("[data-todos]"); if (!vi && !todos) return;
      const ver = (listas[abierto] || []).filter(f => sePuedeQuitar(f) && (vi ? clave(f) === vi.dataset.visto : !filtro || (fichas[clave(f)] || {}).tienda === filtro));
      if (!ver.length) return;
      if (!confirm(vi ? "¿Marcar como visto? Este aviso dejará de salir para toda la oficina." : "¿Marcar como vistos los avisos de " + ver.length + " órdenes" + (filtro ? " de " + filtro : "") + "? Dejarán de salir para toda la oficina.")) return;
      const b = vi || todos; b.disabled = true; b.textContent = "Guardando…"; await quitar(ver);
      if (typeof window.alQuitarAvisos === "function") window.alQuitarAvisos(ver);
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && abierto) { e.stopPropagation(); cerrar(); } }, true);
  }

  async function iniciar() {
    try { cli = client; } catch (e) { return; }   // el cliente de Supabase de la página
    if (!cli || !cli.auth) return;
    const { data } = await cli.auth.getSession(), u = data && data.session && data.session.user; if (!u) return;
    const { data: st } = await cli.from("staff").select("user_id, solo_montajes, solo_deca").eq("user_id", u.id).maybeSingle();
    if (!st || st.solo_montajes || st.solo_deca) return;   // tiendas, montadores y DeCA no tienen bandeja
    yo = u.id; montar(); pintar();
    window.refrescarAvisos = () => cargar().catch(e => console.warn("avisos:", e.message));
    window.refrescarAvisos();
    let ultima = Date.now();
    const toca = () => { if (!document.hidden && Date.now() - ultima >= CADA - 1000) { ultima = Date.now(); window.refrescarAvisos(); } };
    setInterval(toca, CADA); document.addEventListener("visibilitychange", toca);
  }
  window.refrescarAvisos = () => {};
  if (document.readyState === "complete") iniciar(); else window.addEventListener("load", iniciar);
})();
