// ALMMA · Subir el pedido (PDF o foto) de un cliente que YA tiene otro (26-11-2026; todos los casos, 27-12-2026, SQL 236)
// Lo usan la tienda (mis-pedidos.html) y la oficina (pedidos.html: Nueva orden y «Completar con pedido»).
//   1) buscarAbiertas(): pedidos de esa tienda del mismo cliente (nombre, teléfono o nº de pedido): abiertos y, de los últimos 6 meses, entregados y anulados.
//   2) elegirOrden(): crear uno nuevo, completar el que hay, recuperar el anulado, abrir la incidencia… según cómo esté cada uno (casoDe).
//   3) comparar(): cabecera campo a campo, mercancía (nueva / ya está / más / menos / dudosa / ya no va), importes y entrega junto o aparte.
//   4) aplicar(): lo elegido va a la base de datos con completar_orden_con_pedido.
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sinAc = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const palabras = t => sinAc(t).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 1);
  const norm = x => sinAc(x).replace(/[^a-z0-9]+/g, " ").trim();
  const tel9 = x => { const d = String(x || "").replace(/\D/g, ""); return d.length >= 9 ? d.slice(-9) : ""; };
  const fecha = f => String(f || "").slice(0, 10).split("-").reverse().join("/");
  const hoyIso = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });
  const eur = v => Number(v || 0).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true }) + " €";
  const din = v => v ? Number(v).toFixed(2).replace(".", ",") : "";
  const num = v => { v = String(v).replace(/[€\s]/g, ""); if (!v) return 0; if (v.includes(",")) v = v.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, ""); return /^\d+(\.\d+)?$/.test(v) ? Math.round(parseFloat(v) * 100) / 100 : NaN; };
  const CAMPOS = [["nombre_cli", "Cliente"], ["telefono_cli", "Teléfono"], ["domicilio_cli", "Dirección"], ["localidad_cli", "Localidad"], ["num_pedido", "Nº pedido / albarán"]];

  // cómo está un pedido que ya existe
  function casoDe(o) {
    if (o.cierre_motivo) return "anulado";
    if (o.fecha_montaje || o.estado === "completado" || o.estado === "terminado_incidencia") return "entregado";
    if (o.estado === "incidencia" || (o.con_incidencia && o.orden_ant && !o.partida)) return "incidencia";
    if (String(o.fecha_prev_montaje || "").slice(0, 10) === hoyIso()) return "hoy";
    if (o.estado === "agendado" || o.fecha_prev_montaje) return "agendado";
    return o.estado === "recepcionado_total" ? "total" : o.estado === "recepcionado_parcial" ? "parcial" : "proceso";
  }
  const ETQ = {
    proceso: ["Sin recibir", "#54454d", "Aún no ha llegado la mercancía."],
    parcial: ["Recibido en parte", "#a16207", "Ya ha llegado una parte al almacén."],
    total: ["Todo en el almacén", "#c2410c", "Está completo y pendiente de darle día. Si se añade algo, habrá que esperar a que llegue o entregarlo en dos veces."],
    agendado: ["Agendado", "#1d4ed8", "Ya tiene día de montaje. Lo que se añada puede no llegar a tiempo."],
    hoy: ["Se monta HOY", "#b91c1c", "El camión ya lleva este pedido."],
    entregado: ["Entregado", "#15803d", "Ya está montado: no se le puede añadir nada."],
    incidencia: ["Incidencia abierta", "#b91c1c", "Es un arreglo o una reposición de algo ya entregado."],
    anulado: ["Anulado", "#54454d", "Este pedido se anuló."],
  };

  // dos valores «son el mismo» aunque cambien tildes, mayúsculas, espacios o signos (el teléfono, solo cifras)
  function igual(campo, a, b) {
    if (campo === "telefono_cli") { const d = x => String(x || "").replace(/\D/g, "").replace(/^(0034|34)(?=\d{9}$)/, ""); return d(a) === d(b); }
    return norm(a) === norm(b);
  }
  const recibida = l => !!(l && (l.recibido_at || l.recibido === "S"));
  const toks = t => [...new Set(norm(t).split(" ").filter(w => w.length >= 4 || (/\d/.test(w) && w.length >= 2)))];
  // 1 = es lo mismo · 0,x = se parece (hay que preguntar) · 0 = no tiene que ver
  function parecido(a, b) {
    if (norm(a) === norm(b)) return 1;
    const A = toks(a), B = toks(b), com = A.filter(w => B.includes(w)), letras = x => x.filter(w => !/\d/.test(w)), cifras = x => x.filter(w => /\d/.test(w));
    const comL = letras(com).length; if (!comL) return 0;
    const nA = cifras(A), nB = cifras(B), choca = nA.length && nB.length && !nA.some(w => nB.includes(w));   // «150x190» y «135x190» no son lo mismo
    const j = com.length / Math.min(A.length, B.length), mismo = letras(A)[0] === letras(B)[0];
    if (mismo && !choca && j >= .6) return .5 + j * .49;
    return mismo || comL >= 2 ? .2 + j * .2 : 0;
  }
  // empareja uno a uno el documento con la orden. Devuelve { doc: [{descripcion, cantidad, fabricante, tipo, par, q}], sobran: [líneas de la orden que no están en el documento] }
  function emparejar(lineasPdf, merc) {
    const cant = v => Math.max(1, Math.round(parseFloat(String(v).replace(",", ".")) || 1)), doc = [], ord = [];
    lineasPdf.forEach(l => { const d = String(l.descripcion || "").trim(); if (!d) return; const ya = doc.find(x => norm(x.descripcion) === norm(d)); if (ya) ya.cantidad += cant(l.cantidad); else doc.push({ ...l, descripcion: d, cantidad: cant(l.cantidad) }); });
    merc.forEach(l => { const ya = ord.find(x => norm(x.descripcion) === norm(l.descripcion)); if (ya) { ya.q += cant(l.cantidad); ya.lineas.push(l); } else ord.push({ descripcion: l.descripcion, q: cant(l.cantidad), lineas: [l] }); });
    const pares = []; doc.forEach((d, i) => ord.forEach((o, k) => { const s = parecido(d.descripcion, o.descripcion); if (s) pares.push([s, i, k]); }));
    pares.sort((a, b) => b[0] - a[0]);
    for (const [s, i, k] of pares) { const d = doc[i], o = ord[k]; if (d.par || o.usado) continue; d.par = o; o.usado = true; d.seguro = s >= .5; }
    doc.forEach(d => { d.recibida = !!d.par && d.par.lineas.every(recibida); d.tipo = !d.par ? "nueva" : !d.seguro ? "duda" : d.cantidad > d.par.q ? "mas" : d.cantidad < d.par.q ? "menos" : "igual"; });
    // nada coincide y la orden ya tiene mercancía: puede ser lo mismo escrito de otra forma («Composición de salón»), así que se pregunta por todo
    if (ord.length && doc.length && !doc.some(d => d.par && d.seguro)) doc.forEach(d => d.tipo = "duda");
    return { doc, sobran: ord.filter(o => !o.usado) };
  }

  const BT = "display:block;width:100%;text-align:left;margin:6px 0 0;padding:10px 12px;border-radius:7px;cursor:pointer;font-size:14px;";
  const AZUL = BT + "background:#1666a3;color:#fff;border:1px solid #1666a3;font-weight:700", BLANCO = BT + "background:#fff;color:#231219;border:1px solid #cdc0b3;font-weight:600";
  function ventana(html) {
    const f = document.createElement("div");
    f.className = "emergente";   // mis-pedidos.html dentro de «Mi tienda» oculta todo lo demás (body.emb)
    f.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#231219";
    f.innerHTML = '<div style="background:#fff;border-radius:10px;max-width:760px;width:100%;box-sizing:border-box;padding:18px 16px;margin:auto 0">' + html + "</div>";
    document.body.appendChild(f);
    return f;
  }

  async function buscarAbiertas(client, tiendaId, nombre, numPedido, telefono) {
    const A = palabras(nombre), t = tel9(telefono), ref = norm(numPedido).replace(/ /g, ""), refVale = ref.length >= 4 && /\d/.test(ref);
    if (!tiendaId || (!A.length && !t && !refVale)) return [];
    const COL = "anyo, orden, nombre_cli, telefono_cli, telefono2_cli, localidad_cli, num_pedido, estado, fecha_creacion, fecha_prev_montaje, horamont, fecha_montaje, cierre_motivo, con_incidencia, orden_ant, partida";
    const hace6 = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10), q = () => client.from("ordenes").select(COL).eq("tienda_id", tiendaId).order("fecha_creacion", { ascending: false }).limit(1000);
    const [ab, en, an] = await Promise.all([
      q().not("estado", "in", "(completado,terminado_incidencia)").is("fecha_montaje", null),
      q().gte("fecha_montaje", hace6),
      q().eq("cierre_motivo", "anulada").gte("fecha_creacion", hace6),
    ]);
    if (ab.error) return [];   // si falla la búsqueda no se bloquea nada: se crea la orden como siempre (la oficina lo ve en el aviso)
    // si con ese teléfono hay pedidos de muchos clientes, es el de la tienda o el de quien vende: no sirve para reconocer a nadie
    const deTel = t && new Set([...ab.data, ...(en.data || [])].filter(o => tel9(o.telefono_cli) === t).map(o => norm(o.nombre_cli))).size > 3 ? "" : t;
    const vistos = new Set();
    // las que más se parecen, delante: mismo nº de pedido, mismo teléfono, más palabras del nombre en común; a igualdad, las abiertas y las más nuevas
    return [...ab.data, ...(en.data || []), ...(an.data || [])].filter(o => { const k = o.anyo + "/" + o.orden; if (vistos.has(k)) return false; vistos.add(k); return true; }).map(o => {
      const B = palabras(o.nombre_cli), com = A.filter(w => B.includes(w)).length, caso = casoDe(o);
      const mRef = refVale && norm(o.num_pedido).replace(/ /g, "") === ref, mTel = !!deTel && [tel9(o.telefono_cli), tel9(o.telefono2_cli)].includes(deTel);
      const mNom = com >= 1 && com >= Math.min(2, A.length, B.length);
      return { ...o, caso, porque: [mRef && "mismo nº de pedido", mTel && "mismo teléfono", mNom && "mismo nombre"].filter(Boolean), otroTel: mNom && !mTel && !!t && !!tel9(o.telefono_cli),
        nota: (mRef ? 100 : 0) + (mTel ? 50 : 0) + com * 2 / (A.length + B.length || 1) + (["entregado", "anulado"].includes(caso) ? 0 : 10) };
    }).filter(o => o.porque.length).sort((a, b) => b.nota - a.nota).slice(0, 5);
  }

  // devuelve el pedido elegido ({..., recuperar: true} si estaba anulado), "nueva" si quiere crear otro, { nada: texto, abrir: url } si no hay que crear nada, o null si cancela
  function elegirOrden(nombre, lista, opciones = {}) {
    const esTienda = !!opciones.tienda, ficha = o => (esTienda ? "orden_tienda.html" : "pedidos.html") + "?anyo=" + o.anyo + "&orden=" + o.orden;
    const b = (i, ac, txt, st) => '<button type="button" data-i="' + i + '" data-ac="' + ac + '" style="' + (st || BLANCO) + '">' + txt + "</button>";
    return new Promise(resolve => {
      const f = ventana(
        '<h3 style="margin:0 0 8px">«' + esc(nombre) + "» ya tiene " + (lista.length === 1 ? "otro pedido" : "otros pedidos") + "</h3>" +
        '<p style="margin:0 0 12px;color:#54454d;font-size:14px">Mira si lo que has subido es <b>el mismo pedido</b> o <b>una compra distinta</b>.</p>' +
        lista.map((o, i) => {
          const [et, col, exp] = ETQ[o.caso], n = o.anyo + "/" + o.orden;
          const cita = o.caso === "agendado" && o.fecha_prev_montaje ? " para el " + fecha(o.fecha_prev_montaje) : o.caso === "entregado" && o.fecha_montaje ? " el " + fecha(o.fecha_montaje) : "";
          const bot = o.caso === "entregado" ? b(i, "repetido", "Es el mismo pedido, ya está entregado → no crear nada") + b(i, "problema", esTienda ? "Hay un problema con lo entregado → abrirlo y avisar" : "Hay un problema con lo entregado → abrir la orden")
            : o.caso === "incidencia" && esTienda ? b(i, "incid", "Es por ese problema → abrir la incidencia")
            : o.caso === "hoy" && esTienda ? b(i, "hoy", "Es el mismo pedido → no crear nada y abrirlo")
            : o.caso === "anulado" ? b(i, "recuperar", "Es el mismo → recuperarlo y revisarlo")
            : b(i, "completar", "Es el mismo pedido → revisar y completar el " + n);
          return '<div style="border:1px solid #cdc0b3;border-left:6px solid ' + col + ';border-radius:8px;padding:10px 12px;margin-bottom:10px;font-size:14px"><div><b>' + n + '</b> · <b style="color:' + col + '">' + et + esc(cita) + "</b></div>" +
            '<div style="font-size:13px;color:#43333b">' + esc(o.nombre_cli) + (o.localidad_cli ? " · " + esc(o.localidad_cli) : "") + (o.num_pedido ? " · pedido " + esc(o.num_pedido) : "") + " · creado el " + esc(fecha(o.fecha_creacion)) + "</div>" +
            '<div style="font-size:12px;color:#6f5f67;margin-top:2px">' + exp + " Coincide: " + esc(o.porque.join(", ")) + "." + (o.otroTel ? ' <b style="color:#b45309">El teléfono es otro: puede ser otra persona.</b>' : "") + "</div>" + bot + "</div>";
        }).join("") +
        '<button type="button" data-nueva="1" style="' + AZUL + ';text-align:center;padding:12px;font-size:15px">Es otra compra → crear un pedido nuevo</button>' +
        '<button type="button" data-cancel="1" style="' + BLANCO + ';text-align:center">Cancelar</button>');
      f.onclick = e => {
        const x = e.target.closest("button"); if (!x) return;
        f.remove();
        if (x.dataset.nueva) return resolve("nueva");
        if (x.dataset.cancel) return resolve(null);
        const o = lista[+x.dataset.i], n = o.anyo + "/" + o.orden;
        resolve({ completar: o, recuperar: { ...o, recuperar: true },
          repetido: { nada: "No se ha creado: es el pedido " + n + ", que ya está entregado." },
          problema: { nada: "No se ha creado. Abre el pedido " + n + " para avisar del problema.", abrir: ficha(o) },
          incid: { nada: "No se ha creado. Abre la incidencia " + n + " y usa «Modificar» si falta algo.", abrir: ficha(o) + (esTienda ? "&ir=incid" : "") },
          hoy: { nada: "No se ha creado. El pedido " + n + " se monta hoy: si hay que cambiar algo, llama a ALMMA.", abrir: ficha(o) } }[x.dataset.ac]);
      };
    });
  }

  // pdf = { nombre_cli, telefono_cli, domicilio_cli, localidad_cli, num_pedido, lineas: [{descripcion, cantidad, fabricante?}], venta?: {importe_total, entrega_a_cuenta, cobra}, fecha_limite? }
  // devuelve { cabecera, lineas, extra, recuperar } con lo elegido, o null si cancela
  async function comparar(client, anyo, orden, pdf, opciones = {}) {
    const esTienda = !!opciones.tienda, quien = esTienda ? "ALMMA" : "la oficina";
    const [{ data: o, error: e1 }, { data: ls, error: e2 }, { data: av0 }] = await Promise.all([
      client.from("ordenes").select("nombre_cli, telefono_cli, domicilio_cli, localidad_cli, num_pedido, estado, fecha_prev_montaje, horamont, fecha_montaje, cierre_motivo, con_incidencia, orden_ant, partida").eq("anyo", anyo).eq("orden", orden).single(),
      client.from("linorden").select("linea, tipolinea, descripcion, cantidad, recibido, recibido_at").eq("anyo", anyo).eq("orden", orden).order("linea"),
      client.rpc("antes_de_completar", { p_anyo: anyo, p_orden: orden }).then(r => r, () => ({ data: null })),
    ]);
    if (e1 || !o || e2) throw new Error("No se pudo leer la orden " + anyo + "/" + orden + (e1 || e2 ? ": " + (e1 || e2).message : ""));
    const av = av0 || {}, caso = casoDe(o), venta = pdf.venta || {};
    const merc = (ls || []).filter(l => (l.tipolinea || 1) === 1 && (l.descripcion || "").trim());
    const { doc, sobran } = emparejar(pdf.lineas || [], merc);
    const hayRecibido = merc.some(recibida);

    const filas = CAMPOS.map(([k, et]) => {
      const vo = String(o[k] || "").trim(), vp = String(pdf[k] || "").trim();
      let celda;
      if (!vp) celda = '<span style="color:#6f5f67">El documento no lo trae: se deja como está</span>';
      else if (!vo) celda = '<label style="cursor:pointer"><input type="checkbox" data-campo="' + k + '" checked> <b style="color:#15803d">Falta en la orden:</b> poner «' + esc(vp) + "»</label>";
      else if (igual(k, vo, vp)) celda = '<span style="color:#15803d">✓ Coincide</span>';
      else celda = '<div style="color:#b45309;font-weight:600;margin-bottom:2px">⚠ No coincide. ¿Cuál se queda?</div>' +
        '<label style="display:block;cursor:pointer"><input type="radio" name="cp_' + k + '" value="orden" checked> El de la orden: «' + esc(vo) + "»</label>" +
        '<label style="display:block;cursor:pointer"><input type="radio" name="cp_' + k + '" value="pdf" data-campo="' + k + '"> El del documento: «' + esc(vp) + "»</label>";
      return '<tr><td style="padding:7px 8px 7px 0;font-weight:600;vertical-align:top">' + et + '</td><td style="padding:7px 8px;vertical-align:top;color:#43333b">' + (esc(vo) || '<i style="color:#9ca3af">vacío</i>') +
        '</td><td style="padding:7px 0;vertical-align:top">' + celda + "</td></tr>";
    }).join("");

    // avisos según cómo esté el pedido
    const caja = (col, txt) => '<div style="margin:0 0 10px;padding:10px 12px;border:2px solid ' + col + ";border-radius:8px;background:" + col + '14;font-size:14px">' + txt + "</div>";
    const cita = o.fecha_prev_montaje ? fecha(o.fecha_prev_montaje) + (o.horamont ? " (" + o.horamont + ")" : "") : "";
    let avisos = "";
    if (caso === "hoy") avisos += caja("#dc2626", "<b>⚠ Esta orden se monta HOY.</b> Lo que añadas no va en el camión.");
    else if (caso === "agendado") avisos += caja("#dc2626", "<b>⚠ Ya está agendado" + (cita ? " para el " + esc(cita) : "") + ".</b> " + (esTienda ? "La cita se mantiene, pero ALMMA recibirá un aviso para revisarla. No des por hecho que lo nuevo irá ese día." : "La cita se mantiene: revísala y avisa al equipo."));
    else if (caso === "total") avisos += caja("#ea580c", "<b>📦 Toda la mercancía está ya en el almacén.</b> Si añades algo, el pedido vuelve a «recibido en parte» hasta que llegue lo nuevo.");
    else if (caso === "parcial") avisos += caja("#ca8a04", "<b>📦 Ya han llegado " + (av.recibidas ?? merc.filter(recibida).length) + " de " + (av.total ?? merc.length) + " artículos.</b> Lo recibido no se puede cambiar desde aquí.");
    else if (caso === "incidencia") avisos += caja("#dc2626", "<b>⚠ Es una orden de incidencia.</b> Si es una compra distinta, cancela y crea una orden nueva.");
    else if (caso === "anulado") avisos += caja("#54454d", "<b>🚫 Este pedido estaba anulado.</b> Al guardar se recupera y vuelve a estar en marcha, sin día de montaje.");
    if (caso === "agendado" && String(o.fecha_prev_montaje || "9").slice(0, 10) < hoyIso()) avisos += caja("#dc2626", "<b>⚠ Esa fecha ya ha pasado y no consta como entregado.</b> Si el cliente ya lo tiene en casa, cancela y haz un pedido nuevo.");
    if (av.reserva === "reservada") avisos += caja("#7c3aed", "<b>📅 Tiene reservado el " + esc(fecha(av.reserva_fecha)) + ".</b> Lo que añadas también tiene que estar en el almacén ese día" + (Number(av.penalizacion) > 0 ? "; si no, hay una penalización de " + eur(av.penalizacion) : "") + ". Si no va a llegar, mejor un pedido nuevo.");
    if (["aceptada", "confirmada"].includes(av.urgente)) avisos += caja("#7c3aed", "<b>🚚 Tiene una entrega urgente en marcha.</b> Lo que añadas puede no llegar a tiempo, y si sube el precio del montaje, sube también el recargo.");
    if (av.cita_sin_confirmar) avisos += caja("#dc2626", "<b>📲 Hay una cita sin confirmar para el " + esc(fecha(av.cita_sin_confirmar)) + ".</b> Mira si se mantiene.");

    // mercancía
    const TIPO = { nueva: ["Nueva", "#15803d", "#f0fdf4"], igual: ["Ya está en el pedido", "#6f5f67", "#f9fafb"], mas: ["Ahora son más", "#c2410c", "#fff7ed"], menos: ["Ahora son menos", "#c2410c", "#fff7ed"], duda: ["¿Es lo mismo?", "#b45309", "#fefce8"] };
    const lin = (l, i) => {
      const [et, col, fon] = TIPO[l.tipo], rec = l.recibida ? " 🔒 recibido en el almacén" : "", q = l.par ? l.par.q : 0;
      const ch = (txt, marcada) => '<label style="display:block;margin-top:4px;cursor:pointer"><input type="checkbox" data-l="' + i + '"' + (marcada ? " checked" : "") + "> " + txt + "</label>";
      const ra = (v, txt) => '<label style="display:block;margin-top:4px;cursor:pointer"><input type="radio" name="du_' + i + '" data-du="' + i + '" value="' + v + '"> ' + txt + "</label>";
      const abajo = l.tipo === "nueva" ? ch("Añadirlo al pedido", true)
        : l.tipo === "mas" ? '<div style="margin-top:3px">El pedido tiene <b>' + q + "</b>" + rec + " y el documento <b>" + l.cantidad + "</b>.</div>" + ch("Añadir <b>" + (l.cantidad - q) + "</b> más", true)
        : l.tipo === "menos" ? '<div style="margin-top:3px">El pedido tiene <b>' + q + "</b>" + rec + " y el documento <b>" + l.cantidad + "</b>." + (esTienda ? "" : " Si sobran, cámbialo en Líneas.") + "</div>" + (esTienda ? ch("Avisar a ALMMA de que ahora son <b>" + l.cantidad + "</b>", true) : "")
        : l.tipo === "duda" ? (l.par ? '<div style="margin-top:3px">En el pedido hay: «' + esc(q + " × " + l.par.descripcion) + "»" + rec + "</div>" : "") + ra("si", l.par ? "Es lo mismo: ya está en el pedido" : "Ya está en el pedido, escrito de otra forma") + ra("no", "Es otro artículo: <b>añadirlo</b>")
        : (rec ? '<div style="color:#6f5f67">' + rec + "</div>" : "") + (l.recibida && esTienda ? "" : ch("Añadirlo otra vez", false));
      return '<div data-fila="' + i + '" style="padding:8px 10px;border:1px solid ' + col + "55;background:" + fon + ';border-radius:6px;margin-bottom:6px;font-size:13px"><div style="display:flex;gap:8px;justify-content:space-between"><span><b>' + esc(l.cantidad) + "</b> × " + esc(l.descripcion) +
        (l.fabricante ? ' <span style="color:#6f5f67">(' + esc(l.fabricante) + ")</span>" : "") + '</span><b style="font-size:12px;text-align:right;color:' + col + '">' + et + "</b></div>" + abajo + "</div>";
    };
    const dudas = doc.filter(l => l.tipo === "duda").length;
    const htmlMerc = doc.length ? (dudas ? '<div style="margin-bottom:6px;font-size:13px;color:#92400e">⚠ Hay ' + dudas + (dudas === 1 ? " artículo" : " artículos") + ' que no sabemos si ya está' + (dudas === 1 ? "" : "n") + ' en el pedido. Dilo tú. <a href="#" data-todo="si">Ya está todo</a> · <a href="#" data-todo="no">Todo es nuevo</a></div>' : "") + doc.map(lin).join("")
      : '<p style="margin:0;font-size:13px;color:#6f5f67">El documento no trae artículos.</p>';
    const htmlSobran = doc.length && sobran.length ? '<details style="margin-top:8px;font-size:13px"' + (dudas ? "" : " open") + '><summary style="cursor:pointer;font-weight:600">En el pedido, pero no en este documento (' + sobran.length + ")</summary>" +
      '<p style="margin:4px 0;color:#6f5f67">Se quedan como están.' + (esTienda ? " Marca solo lo que el cliente ya no quiere: ALMMA recibirá el aviso." : "") + "</p>" +
      sobran.map((s, i) => (esTienda ? '<label style="display:block;padding:3px 0;cursor:pointer"><input type="checkbox" data-sobra="' + i + '"> Ya no va: ' : "<div>· ") + esc(s.q + " × " + s.descripcion) + (s.lineas.every(recibida) ? ' <b style="color:#15803d">✓ recibido</b>' : "") + (esTienda ? "</label>" : "</div>")).join("") + "</details>" : "";

    // todo lo de la orden ya ha llegado y el documento no coincide: suele ser la misma mercancía, que el albarán del fabricante detalla
    // de otra forma («composición de salón» contra sus módulos). Se pregunta una vez, antes de ir artículo por artículo (Arturo, 31-12-2026)
    const pideMisma = merc.length > 0 && merc.every(recibida) && !["hoy", "incidencia"].includes(caso) && doc.some(l => ["nueva", "mas", "duda"].includes(l.tipo));
    const lista = (ls, n) => '<ul style="margin:3px 0 0;padding-left:18px">' + ls.slice(0, n).map(x => "<li>" + esc(x) + "</li>").join("") + (ls.length > n ? "<li>y " + (ls.length - n) + " más</li>" : "") + "</ul>";
    const htmlMisma = pideMisma ? '<div id="cp_misma" style="margin-bottom:10px;padding:12px;border:2px solid #1666a3;border-radius:8px;background:#eff7fd;font-size:14px"><b>📦 Lo de este documento, ¿es la mercancía que ya ha llegado?</b>' +
      '<div style="font-size:13px;margin-top:3px">El fabricante la detalla pieza a pieza y la tienda no, así que puede ser lo mismo con otro nombre.</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px 20px;margin:8px 0;font-size:13px"><div style="flex:1 1 240px"><b>Ya en el almacén</b>' + lista(merc.map(l => (l.cantidad ?? 1) + " × " + l.descripcion), 8) + '</div><div style="flex:1 1 240px"><b>En el documento</b>' + lista(doc.map(l => l.cantidad + " × " + l.descripcion), 8) + "</div></div>" +
      '<label style="display:block;margin-top:5px;cursor:pointer"><input type="radio" name="cp_misma" value="si"> <b>Sí, es la misma:</b> guardar el pedido sin añadir artículos</label>' +
      '<label style="display:block;margin-top:5px;cursor:pointer"><input type="radio" name="cp_misma" value="no"> <b>No, o falta algo por llegar:</b> lo reviso artículo por artículo</label></div>' : "";

    // importes
    const total = Number(venta.importe_total) || 0, cuenta = Number(venta.entrega_a_cuenta) || 0, hay = Number(av.importe_total) || 0, hayCta = Number(av.entrega_a_cuenta) || 0;
    const cerrado = Number(av.cobrado) > 0 || !!av.facturado, difTot = hay > 0 && total > 0 && Math.abs(total - hay) > .009, difCta = hay > 0 && total > 0 && !difTot && Math.abs(cuenta - hayCta) > .009;
    const conAlgoNuevo = doc.some(l => ["nueva", "mas", "duda"].includes(l.tipo)), pideImporte = !hay ? total > cuenta && !venta.cobra : !cerrado && (difTot || difCta || (conAlgoNuevo && !total));
    const rI = (v, txt, ch) => '<label style="display:block;margin-top:5px;cursor:pointer"><input type="radio" name="cp_imp" value="' + v + '"' + (ch ? " checked" : "") + "> " + txt + "</label>";
    const hayTxt = "El pedido tiene un precio de venta de <b>" + eur(hay) + "</b> (a cuenta, " + eur(hayCta) + ")";
    const htmlImp = !hay && !pideImporte ? "" : hay && cerrado ? (difTot || difCta ? '<h4 style="margin:16px 0 4px">3. Precio de venta</h4><p style="margin:0;font-size:13px">' + hayTxt + " y el documento, " + eur(total) + ". Ya hay un cobro o una factura, así que no se cambia desde aquí" + (esTienda ? ": ALMMA recibirá el aviso." : ".") + "</p>" : "")
      : !pideImporte ? "" : '<h4 style="margin:16px 0 4px">3. Precio de venta</h4><div style="font-size:13px;padding:10px 12px;border:1px solid #cdc0b3;border-radius:8px">' + (hay ? hayTxt : "El pedido no tiene precio de venta puesto") +
        (total ? " y el documento, <b>" + eur(total) + "</b> (a cuenta, " + eur(cuenta) + ")." : ". El documento no trae precio.") + ' <b>¿Qué hacemos?</b>' +
        (!hay ? rI("total", "Poner lo del documento", true) : difTot ? rI("total", "<b>" + eur(total) + "</b> es el total de todo el pedido") + rI("suma", eur(total) + " es solo lo de ahora: se suma → <b>" + eur(hay + total) + "</b>") : difCta ? rI("total", "Poner lo del documento: a cuenta, <b>" + eur(cuenta) + "</b>") : "") +
        rI("otro", "Escribir otro precio") + rI("dejar", !hay ? "Dejarlo sin precio" : "Dejar " + eur(hay) + (conAlgoNuevo && !total ? " (no cambia, o no lo sé)" : ""), hay && !difTot && !difCta) +
        '<div id="cp_imp_det" hidden style="margin-top:8px;padding-top:8px;border-top:1px dashed #cdc0b3"><label>Precio total <input id="cp_tot" inputmode="decimal" autocomplete="off" style="width:110px;font-size:16px;padding:5px"></label> ' +
        '<label style="margin-left:8px">A cuenta <input id="cp_cta" inputmode="decimal" autocomplete="off" style="width:110px;font-size:16px;padding:5px"></label><div id="cp_queda" style="margin-top:6px"></div>' +
        '<div id="cp_cobra" style="margin-top:4px">¿Quién se lo cobra al cliente? <label><input type="radio" name="cp_quien" value="almma"> ALMMA al entregar</label> <label><input type="radio" name="cp_quien" value="tienda"> ' + (esTienda ? "Nosotros, la tienda" : "La tienda") + "</label></div></div></div>";

    const pideEntrega = conAlgoNuevo && caso !== "anulado" && (hayRecibido || caso === "agendado");
    const htmlEnt = pideEntrega && esTienda ? '<div id="cp_ent"><h4 style="margin:16px 0 4px">' + (htmlImp ? 4 : 3) + '. ¿Cómo lo entregamos?</h4><div style="font-size:13px">' +
      [["", "Que lo decida ALMMA"], ["junto", "Todo junto, cuando llegue lo nuevo"], ["aparte", "Ya lo que hay, y lo nuevo en otra entrega (puede llevar el montaje en dos veces)"]].map(([v, t], i) => '<label style="display:block;margin-top:4px;cursor:pointer"><input type="radio" name="cp_ent" value="' + v + '"' + (i ? "" : " checked") + "> " + t + "</label>").join("") + "</div></div>" : "";

    const html =
      '<h3 style="margin:0 0 4px">' + (opciones.recuperar ? "Recuperar y completar" : "Completar") + " el pedido " + anyo + "/" + orden + "</h3>" +
      '<p style="margin:0 0 12px;color:#54454d;font-size:14px">Revisa lo que trae el documento frente a lo que ya hay. El documento se guardará en el pedido.</p>' + avisos +
      '<h4 style="margin:0 0 4px">1. Datos del cliente</h4>' +
      '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:#6f5f67;font-size:12px;text-align:left"><th style="padding:4px 8px 4px 0"></th><th style="padding:4px 8px">En el pedido</th><th style="padding:4px 0">Según el documento</th></tr>' + filas + "</table></div>" +
      '<h4 style="margin:16px 0 4px">2. Mercancía</h4>' + htmlMisma + (pideMisma ? '<div id="cp_uno" hidden>' : "<div>") + htmlMerc + htmlSobran + "</div>" + htmlImp + htmlEnt +
      '<div id="cp_error" style="display:none;margin-top:12px;padding:9px 12px;border-radius:7px;background:#fee2e2;color:#991b1b;font-weight:600;font-size:14px"></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button type="button" data-ok="1" style="padding:11px 18px;font-size:15px;font-weight:700;background:#1666a3;color:#fff;border:none;border-radius:6px;cursor:pointer">💾 Guardar en el pedido</button>' +
      '<button type="button" data-cancel="1" style="padding:11px 18px;background:#fff;color:#231219;border:1px solid #cdc0b3;border-radius:6px;cursor:pointer">Cancelar</button></div>';

    return new Promise(resolve => {
      const f = ventana(html), $ = s => f.querySelector(s), modo = () => ($('[name="cp_imp"]:checked') || {}).value;
      const queda = () => { const t = num($("#cp_tot").value), c = num($("#cp_cta").value); return t >= c ? Math.round((t - c) * 100) / 100 : NaN; };
      const refrescar = e => {
        if (e && $("#cp_error").style.display === "block") { $("#cp_error").style.display = "none"; f.querySelectorAll('[style*="outline"]').forEach(x => x.style.outline = ""); }
        const det = $("#cp_imp_det");
        if (det) {
          if (e && e.target.name === "cp_imp") {
            const m = modo(), s = m === "suma", y = m === "total";
            $("#cp_tot").value = din(s ? hay + total : y ? total : hay); $("#cp_cta").value = din(s ? hayCta + cuenta : y ? cuenta : hayCta);
            const co = venta.cobra || (Number(av.importe_pendiente) > 0 ? "almma" : ""); f.querySelectorAll('[name="cp_quien"]').forEach(r => r.checked = r.value === co);
          }
          det.hidden = !modo() || modo() === "dejar";
          const q = queda(); $("#cp_queda").innerHTML = q > 0 ? "Quedan por pagar <b>" + eur(q) + "</b>" : q === 0 ? "No queda nada por pagar" : '<span style="color:#b91c1c">Revisa los importes</span>';
          $("#cp_cobra").style.display = q > 0 ? "" : "none";
        }
      };
      // «es la misma»: se esconden los artículos y la pregunta de la entrega; «no»: salen como siempre
      const misma = () => (($('[name="cp_misma"]:checked') || {}).value);
      if (pideMisma) f.addEventListener("change", e => { if (e.target.name !== "cp_misma") return; $("#cp_uno").hidden = misma() !== "no"; if ($("#cp_ent")) $("#cp_ent").hidden = misma() === "si"; });
      refrescar();
      if ($("#cp_tot") && modo() === "total") refrescar({ target: $('[name="cp_imp"]:checked') });
      f.addEventListener("change", refrescar); f.addEventListener("input", refrescar);
      const mal = (txt, el) => { const c = $("#cp_error"); c.textContent = txt; c.style.display = "block"; if (el) { el.style.outline = "3px solid #dc2626"; el.scrollIntoView({ block: "center" }); } };
      f.onclick = e => {
        const a = e.target.closest("a[data-todo]");
        if (a) { e.preventDefault(); f.querySelectorAll('[data-du][value="' + a.dataset.todo + '"]').forEach(r => r.checked = true); return; }
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.cancel) { f.remove(); resolve(null); return; }
        if (!b.dataset.ok) return;
        f.querySelectorAll("[data-fila]").forEach(x => x.style.outline = "");
        const cabecera = {}, lineas = [], cambian = [], marcada = i => !!(f.querySelector('[data-l="' + i + '"]') || {}).checked;
        f.querySelectorAll("input[data-campo]:checked").forEach(c => { cabecera[c.dataset.campo] = String(pdf[c.dataset.campo] || "").trim(); });
        if (pideMisma && !misma()) return mal("Di si lo del documento es la mercancía que ya ha llegado.", $("#cp_misma"));
        const revisa = misma() !== "si";
        for (let i = 0; revisa && i < doc.length; i++) {
          const l = doc[i];
          if (l.tipo === "duda") { const r = f.querySelector('[data-du="' + i + '"]:checked'); if (!r) return mal("Di si «" + l.descripcion + "» ya está en el pedido o es otro artículo.", $('[data-fila="' + i + '"]')); if (r.value === "no") lineas.push(l); }
          else if (!marcada(i)) continue;
          else if (l.tipo === "mas") lineas.push({ ...l, cantidad: l.cantidad - l.par.q });
          else if (l.tipo === "menos") cambian.push({ linea: l.par.lineas[0].linea, cantidad: l.cantidad });
          else lineas.push(l);
        }
        if (revisa) f.querySelectorAll("[data-sobra]:checked").forEach(c => sobran[+c.dataset.sobra].lineas.forEach(x => cambian.push({ linea: x.linea, cantidad: 0 })));
        const extra = {};
        if (cambian.length) extra.cambian = cambian;
        if (pdf.fecha_limite) extra.fecha_limite = pdf.fecha_limite;
        if (!hay && !pideImporte) { if (total) extra.venta = { modo: "total", importe_total: total, entrega_a_cuenta: cuenta, cobra: venta.cobra || null }; }
        else if (hay && cerrado) { if (difTot || difCta) extra.venta = { modo: "total", importe_total: total, entrega_a_cuenta: cuenta, cobra: venta.cobra || null, documento: total }; }
        else if (pideImporte) {
          const m = modo(); if (!m) return mal("Di qué hacemos con el precio de venta.", $('[name="cp_imp"]').closest("div"));
          if (m === "dejar") extra.venta = { modo: m, documento: total || null };
          else {
            const t = num($("#cp_tot").value), c = num($("#cp_cta").value), q = queda(), co = ($('[name="cp_quien"]:checked') || {}).value;
            if (!(t > 0) || !(c >= 0) || !(q >= 0)) return mal("Revisa el precio: el total tiene que ser mayor que lo pagado a cuenta.", $("#cp_imp_det"));
            if (q > 0 && !co) return mal("Di quién cobra al cliente los " + eur(q) + " que quedan.", $("#cp_cobra"));
            extra.venta = { modo: m, importe_total: t, entrega_a_cuenta: c, cobra: q > 0 ? co : null, documento: total || null };
          }
        }
        const ent = ($('[name="cp_ent"]:checked') || {}).value; if (ent && lineas.length) extra.entrega = ent;
        f.remove();
        resolve({ cabecera, lineas, extra, recuperar: !!opciones.recuperar });
      };
    });
  }

  // manda lo elegido a la base de datos; devuelve {cabecera, lineas, importes, estado}
  async function aplicar(client, anyo, orden, el) {
    if (el.recuperar) { const { error } = await client.rpc("recuperar_orden", { p_anyo: anyo, p_orden: orden, p_motivo: "Se ha vuelto a subir el pedido" }); if (error) throw new Error(error.message); }
    const extra = el.extra && Object.keys(el.extra).length ? el.extra : null;
    if (!Object.keys(el.cabecera).length && !el.lineas.length && !extra) return { cabecera: 0, lineas: 0, recuperado: el.recuperar };
    const { data, error } = await client.rpc("completar_orden_con_pedido", {
      p_anyo: anyo, p_orden: orden, p_cabecera: el.cabecera,
      p_lineas: el.lineas.map(l => ({ descripcion: String(l.descripcion || "").trim(), cantidad: Math.max(1, Math.round(parseFloat(String(l.cantidad).replace(",", ".")) || 1)), proveedor: l.proveedor ?? null })), p_extra: extra,
    });
    if (error) {
      if (/completar_orden_con_pedido/.test(error.message || "") && /function|funci/i.test(error.message || "")) throw new Error("Falta preparar la base de datos para completar órdenes (SQL 236). Avisa a ALMMA.");
      throw new Error((el.recuperar ? "El pedido se ha recuperado, pero no se ha podido completar: " : "") + error.message);
    }
    return { ...(data || {}), recuperado: el.recuperar, pedidoCambios: !!(extra && extra.cambian) };
  }

  // frase para el aviso final: «2 datos del cliente actualizados y 1 línea añadida»
  function resumen(r) {
    const p = [];
    if (r.recuperado) p.push("recuperado");
    if (r.cabecera) p.push(r.cabecera + (r.cabecera === 1 ? " dato del cliente actualizado" : " datos del cliente actualizados"));
    if (r.lineas) p.push(r.lineas + (r.lineas === 1 ? " línea de mercancía añadida" : " líneas de mercancía añadidas"));
    if (r.importes) p.push("precio de venta revisado");
    if (r.pedidoCambios) p.push("ALMMA avisada de lo que ya no va");
    return (p.length ? p.join(", ") : "sin cambios en los datos ni en la mercancía") + (r.aviso_oficina ? ". ⚠ Se ha avisado a la oficina de ALMMA para que revise la fecha" : "");
  }

  window.CompletarPedido = { buscarAbiertas, elegirOrden, comparar, aplicar, resumen, emparejar, casoDe };
})();
