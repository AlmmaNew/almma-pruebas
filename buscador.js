/* ALMMA · buscador único de la oficina (30-12-2026, petición de Arturo). Ventana que abre «🔍 Buscar» (o Ctrl+K) en todas las pantallas:
   busca ÓRDENES (número, cliente, teléfono, referencia, dirección o población), facturas por su número y PANTALLAS.
   La carga menu_oficina.js la primera vez que se pulsa; Inicio la enlaza porque usa ALMMA_APARTADOS en su propio buscador.
   Sin SQL: lee «ordenes» y «cabfacturas», así que cada uno encuentra solo lo que ya podía ver.
   Una orden se abre en la ventana de las fichas (volver.js), sin perder la pantalla en la que se está. */
(function () {
  const A = (ico, t, d, href, claves) => ({ ico, t, d, href, claves: claves || "" });
  /* apartados de dentro de las pantallas, con palabras clave (sinónimos). Pantalla o pestaña nueva → añadirla aquí */
  window.ALMMA_APARTADOS = function (st) {
    const finanzas = st.finanzas;
    return [
      A("🔀", "Pasar líneas a otra orden", "Peticiones especiales", "especiales.html", "mover cambiar linea articulo orden referencia equivocada peticion especial"),
      A("👥", "Clientes con varias órdenes", "Peticiones especiales", "clientes_ordenes.html", "cliente repetido dos ordenes mas de una abierta juntas mismo viaje duplicado"),
      A("💶", "Tarifas", "Precios de cada tarifa, tarifa de cada tienda y PDF", "tarifas.html", "tarifa precios pvp porcentaje montaje servicios"),
      A("💶", "Precios de cada tarifa", "Tarifas", "tarifas.html?tab=precios", "tarifa precio importe porcentaje conceptos"),
      A("🏬", "Tarifa de cada tienda", "Tarifas", "tarifas.html?tab=tiendas", "tarifa asignada tienda cliente"),
      A("📊", "Qué artículos se consumen", "Tarifas · estadística", "tarifas.html?tab=estad", "estadistica consumo articulos tarifa"),
      A("📅", "Fecha de inicio de las tarifas", "Tarifas", "tarifas.html?tab=ajustes", "tarifa inicio desde ajustes"),
      A("📧", "Enviar tarifas 2027 a las tiendas", "Tarifas", "tarifas.html?tab=envio", "tarifa email correo enviar pdf 2027"),
      A("🏬", "Stock de las tiendas", "Unidades, mínimos, entradas y salidas de cada tienda", "stock.html", "stock existencias inventario unidades minimo articulos tienda recuento entrada salida"),
      A("🍳", "Presupuesto de cocina", "Calculadora con la tarifa de cocinas", "presupuesto_cocina.html", "presupuesto cocina cocinas calculadora metros muebles bajos altos campana electrodomesticos"),
      A("✉️", "Correos a las tiendas", "Cartas y archivos a una o varias tiendas, y copia de los enviados", "correos.html", "correo email mail carta enviar masivo tiendas subida precios aumento 2027 adjunto"),
      A("⚠️", "Incidencias por arreglar", "Órdenes de incidencia sin terminar", "incidencias.html", "incidencia problema reclamacion rotura reponer queja"), A("⚠️", "Problemas apuntados", "Incidencias: lo que apuntan montador y oficina, y si alguien lo arregla", "incidencias.html?tab=apuntados", "incidencia problema apuntado resuelta foto"),
      A("🔔", "Recordatorios de mañana", "Agenda · WhatsApp a los clientes del día siguiente", "agenda.html?vista=rec", "recordatorio cita whatsapp manana aviso cliente"),
      A("⚡", "Urgentes y entregas 24h–48h", "Agenda · salen las primeras", "agenda.html", "urgente 24 48 entrega rapida"),
      A("🗺", "Mapa de zonas y propuesta de rutas", "Mapa y rutas", "planificar.html", "mapa zona comarca ruta propuesta equipos citas agendar"),
      A("👥", "Equipos de montaje", "Agenda", "agenda.html", "equipo montadores grupo"),
      A("🗺", "Mapa de los montajes de un día", "Agenda", "agenda.html?mapa=1", "mapa dia pueblo sin agendar"),
      A("📄", "Hoja de ruta", "Rutas", "rutas.html", "hoja ruta pdf camion montadores semana listado"),
      A("🚚", "Entrega urgente y reserva de fecha de una orden", "Órdenes · ficha de la orden, pestaña Pedido", "pedidos.html", "entrega urgente 24 48 reserva fecha recargo"),
      A("🏪", "Tiendas", "Sistema", "sistema.html?cat=tiendas", "tienda cliente datos cif telefono email direccion vendedores ven todo"),
      A("🏭", "Fabricantes", "Sistema", "sistema.html?cat=fabricantes", "fabricante proveedor marca"),
      A("🧑‍💼", "Vendedores", "Sistema · dependientes de las tiendas", "sistema.html?cat=dependientes", "vendedor dependiente tienda"),
      A("👷", "Montadores", "Sistema", "sistema.html?cat=montadores", "montador dni nombre completo"),
      A("📦", "Artículos", "Sistema", "sistema.html?cat=articulos", "articulo referencia producto catalogo"),
      A("⏳", "Pendientes de facturar", "Facturación", "facturas.html", "pendiente facturar facturacion"),
      A("📝", "Borradores de factura", "Facturación", "facturas.html?tab=borrador", "borrador factura contabilizar"),
      A("🧾", "Facturas emitidas", "Facturación", "facturas.html?tab=web", "factura emitida rectificativa corregir importes anadir lineas qr imprimir pdf albaranes"),
      A("🗄", "Facturas del programa antiguo", "Facturación", "facturas.html?tab=programa_antiguo", "factura antigua anterior"),
      A("🎉", "Festivos y puentes", "Ausencias y vacaciones", "ausencias.html", "festivo puente fiesta local calendario"),
      A("📍", "Albaranes por tienda", "Consulta almacén", "recepcion.html", "albaran tienda pdf"),
      A("↩️", "Albaranes de devolución y mercancía para devolver", "Devoluciones a fábrica", "devoluciones.html", "devolucion devolver fabrica roto defecto recoger albaran salida tirar seur"),
      A("📞", "Llamadas y WhatsApp con clientes", "Contacto con clientes", "contactos.html", "llamada telefono whatsapp cliente respuesta cita"),
      st.es_admin && A("👤", "Usuarios y accesos", "Administración", "admin.html?tab=usuarios", "usuario cuenta acceso contrasena bloquear permisos crear alta baja"),
      st.es_admin && A("👁", "Ver como una tienda", "Administración · simulador", "admin.html?tab=vista", "simular simulador tienda ver como vista dependiente vendedor"),
      st.es_admin && A("🖥", "Control del sistema", "Administración", "admin.html?tab=control", "control sistema"),
      st.es_admin && A("📄", "PDF de las tarifas", "Administración", "admin.html?tab=tarifas", "tarifa pdf subir cambiar"),
      st.es_admin && A("🚛", "Camiones", "Administración", "admin.html?tab=camiones", "camion matricula furgoneta vehiculo"),
      st.es_admin && A("🎉", "Festivos", "Administración", "admin.html?tab=festivos", "festivo puente fiesta"),
      st.es_admin && A("📱", "Mi día de los montadores", "Administración", "admin.html?tab=miDia", "mi dia montador movil"),
      st.es_admin && A("📜", "Condiciones de las tiendas", "Administración", "admin.html?tab=condiciones", "condiciones rgpd proteccion datos aceptacion"),
      ...(finanzas ? [["resumen", "Resumen anual", "resumen ano"], ["mes", "Mes", "mes mensual"], ["liq", "Liquidación socios", "liquidacion socios arturo jose reparto"],
        ["libro", "Libro de facturas", "libro facturas"], ["cobros", "Cobros", "cobro cobrado pago registrar"], ["pend", "Pendientes de cobro", "pendiente cobro deuda debe impagado"],
        ["cli", "Por cliente", "cliente"], ["tel", "Teléfonos de clientes", "telefono movil whatsapp cliente"], ["pers", "Personal", "personal nomina trabajador adelanto"],
        ["tar", "Tarifas de montaje (Contabilidad)", "tarifa montaje porcentaje"], ["iva", "IVA y modelos", "iva modelo 303 130 347 hacienda impuestos"], ["mayor", "Libro mayor", "libro mayor asientos cuentas"]]
        .map(([k, t, c]) => A("📒", t, "Contabilidad", "contabilidad.html?tab=" + k, c + " contabilidad")) : []),
      A("🔀", "Diagrama de flujo de una orden", "Diagramas de flujo", "flujo.html", "flujo pasos estado orden diagrama"),
      A("📦", "Camino de la mercancía", "Diagramas de flujo", "flujo_mercancia.html", "flujo mercancia diagrama"),
      A("📍", "Diagrama de la planificación", "Diagramas de flujo", "flujo_planificacion.html", "flujo planificacion cita diagrama"),
      A("⚠️", "Diagrama de las incidencias", "Diagramas de flujo", "flujo_incidencias.html", "flujo incidencia diagrama"),
      A("↩️", "Diagrama de las devoluciones", "Diagramas de flujo", "flujo_devoluciones.html", "flujo devolucion fabrica diagrama"),
      A("🧾", "Diagrama de la facturación", "Diagramas de flujo", "flujo_facturacion.html", "flujo factura cobro diagrama"),
      A("❓", "Ayuda de la oficina", "Ayuda", "ayuda_staff.html", "ayuda manual guia como se hace"),
      A("🔑", "Cambiar mi contraseña", "Mi perfil", "perfil.html", "contrasena password clave email"),
    ].filter(Boolean);
    };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const llano = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const VAR = { a: "[aáàäâ]", e: "[eéèëê]", i: "[iíìïî]", o: "[oóòöô]", u: "[uúùüû]", n: "[nñ]", c: "[cç]" };   // como busqueda.js
  const conTildes = t => t.replace(/[aeiounc]/g, x => VAR[x]);
  const raiz = t => t.length > 4 ? t.replace(/(es|s)$/, "") : t;
  const fd = d => d ? String(d).slice(0, 10).split("-").reverse().join("/") : "";
  const EST = { en_proceso: ["En proceso", "#e2e8f0", "#334155"], recepcionado_parcial: ["Recepción parcial", "#fef9c3", "#713f12"], recepcionado_total: ["Recepcionada", "#ffedd5", "#9a3412"], agendado: ["Agendada", "#dbeafe", "#1e40af"], completado: ["Completada", "#bbf7d0", "#14532d"], terminado_incidencia: ["⚠ Con incidencia", "#bbf7d0", "#991b1b"], incidencia: ["⚠ Incidencia", "#fee2e2", "#991b1b"] };
  const SEL = "anyo, orden, nombre_cli, telefono_cli, telefono2_cli, domicilio_cli, localidad_cli, num_pedido, estado, con_incidencia, cierre_motivo, fecha_montaje, fecha_prev_montaje, tiendas(nombre, nombre_comercial)";
  const TOPE = 30, SOBRAN = new Set(["calle", "carrer", "avenida", "avda", "av", "plaza", "pza", "c", "de", "del", "la", "el", "los", "las", "y"]);

  /* ---------- qué se ha escrito ---------- */
  // devuelve una función que, dada una consulta de ordenes, le pone los filtros
  function entender(q) {
    let m;
    if ((m = /^(20\d\d)\s*[\/\-]\s*(\d{1,5})$/.exec(q))) return { filtros: [c => c.eq("anyo", +m[1]).eq("orden", +m[2])], todo: true };
    if ((m = /^(\d{1,5})\s*\/\s*(20\d\d)$/.exec(q))) return { filtros: [c => c.eq("anyo", +m[2]).eq("orden", +m[1])], todo: true };
    if (/^[\d\s.\-+]+$/.test(q)) {
      const n = q.replace(/\D/g, "");
      if (!n) return null;
      if (n.length <= 5) return { filtros: [c => c.eq("orden", +n), c => c.filter("num_pedido", "imatch", n)] };
      // teléfono o referencia: da igual cómo estén puestos los espacios
      const t = [...(/^(00)?34\d{9}$/.test(n) ? n.slice(-9) : n)].join("[^0-9]*");
      return { filtros: [c => c.or(["telefono_cli", "telefono2_cli", "num_pedido"].map(k => k + '.imatch."' + t + '"').join(","))] };
    }
    const todas = llano(q).split(/[^a-z0-9]+/).filter(Boolean), utiles = todas.filter(t => !SOBRAN.has(t)), ts = (utiles.length ? utiles : todas).slice(0, 6);
    if (!ts.length || ts.join("").length < 2) return null;
    // cada palabra tiene que estar en algún sitio (al principio de una palabra): «garcia torrent» = García, en Torrent
    return { filtros: [c => ts.reduce((c, t) => { const r = conTildes(t); return c.or(["nombre_cli", "domicilio_cli", "localidad_cli"].map(k => k + '.imatch."(^|[^a-z0-9áéíóúàèòüïñç])' + r + '"').concat('num_pedido.imatch."' + r + '"').join(",")); }, c)] };
  }
  async function buscarOrdenes(ent, viejas, cli) {
    const corte = new Date().getFullYear() - 2, rs = await Promise.all(ent.filtros.map(f => {
      let c = f(cli.from("ordenes").select(SEL)); if (!ent.todo) c = viejas ? c.lt("anyo", corte) : c.gte("anyo", corte);
      return c.order("anyo", { ascending: false }).order("orden", { ascending: false }).limit(TOPE + 1);
    }));
    const mal = rs.find(r => r.error); if (mal) throw mal.error;
    const v = new Set(); return rs.flatMap(r => r.data).filter(o => { const k = o.anyo + "/" + o.orden; return !v.has(k) && v.add(k); });
  }

  /* ---------- la ventana ---------- */
  const CSS = `#bq{position:fixed;inset:0;z-index:2147483050;background:#0f172a80;padding:7vh 12px 20px;font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#2c1721;text-align:left}
#bq *{box-sizing:border-box}#bq .v{max-width:820px;max-height:100%;margin:0 auto;display:flex;flex-direction:column;background:#fff;border:3px solid #2c1721;border-radius:16px;overflow:hidden;box-shadow:0 18px 40px #0006}
#bq .c{display:flex;gap:8px;padding:12px;background:#f8f3e4;border-bottom:2px solid #2c1721}#bq input{flex:1;min-width:0;width:auto;margin:0;height:50px;padding:0 14px;border:2px solid #8d7d85;border-radius:12px;background:#fff;color:#2c1721;font-family:inherit;font-size:19px;font-weight:600}
#bq input:focus{outline:3px solid #4db8ea}#bq button{margin:0;border:2px solid #2c1721;border-radius:12px;background:#fff;color:#2c1721;font-family:inherit;font-size:16px;line-height:1.2;font-weight:600;padding:8px 16px;min-height:44px;width:auto;cursor:pointer;box-shadow:none}
#bq .r{overflow-y:auto;padding:6px 12px 14px}#bq h3{margin:12px 6px 4px;font-size:14px;font-weight:700;color:#65565d;letter-spacing:0;text-transform:none}
#bq a.f{display:flex;gap:4px 14px;align-items:center;padding:10px 12px;border-radius:12px;color:#2c1721;text-decoration:none;border:2px solid transparent}#bq a.f:hover{background:#fdf6dd}#bq a.f.on{background:#f3ebdc;border-color:#dcc8a6}
#bq a.f em{font-style:normal;font-size:22px;width:30px;text-align:center;flex:none}#bq a.f>span{flex:1;min-width:0;overflow-wrap:anywhere}#bq a.f b{font-size:17px}#bq a.f small{display:block;font-size:14.5px;color:#4b4535}#bq a.f i{flex:none;font-style:normal;text-align:right;font-size:13.5px;color:#4b4535}#bq a.f i u{display:inline-block;text-decoration:none;border-radius:8px;padding:2px 9px;font-weight:700}
#bq p{margin:14px 8px;color:#4b4535}#bq mark{background:#ead9bb;color:inherit;border-radius:3px}
@media(max-width:700px){#bq{padding:8px 6px}#bq a.f{flex-wrap:wrap}#bq a.f i{flex-basis:100%;text-align:left}}@media print{#bq{display:none}}`;
  let caja = null, turno = 0, pendiente = false, foco = null, st = {}, cli = null, espera = null;
  const enPedidos = () => /(^|\/)pedidos(\.html)?$/.test(location.pathname);
  const fila = (href, ico, tit, sub, der, orden) => '<a class="f" href="' + esc(href) + '"' + (orden ? ' data-o="' + orden + '" target="_blank"' : "") + "><em>" + ico + "</em><span><b>" + tit + "</b><small>" + sub + "</small></span>" + (der ? "<i>" + der + "</i>" : "") + "</a>";
  function marcar(t, ts) {   // resalta lo que ha coincidido (se compara sin tildes, letra a letra)
    const s = String(t ?? ""), l = [...s].map(c => llano(c)[0] || " ").join(""); if (l.length !== s.length) return esc(s);
    const on = Array(s.length).fill(false); ts.forEach(x => { for (let i = l.indexOf(x); i >= 0; i = l.indexOf(x, i + 1)) if (!i || !/[a-z0-9]/.test(l[i - 1])) on.fill(true, i, i + x.length); });
    let h = ""; for (let i = 0; i < s.length; i++) h += (on[i] && !on[i - 1] ? "<mark>" : "") + esc(s[i]) + (on[i] && !on[i + 1] ? "</mark>" : ""); return h;
  }
  function filaOrden(o, ts) {
    const e = o.cierre_motivo ? ["🚫 Cerrada sin montar", "#e5e7eb", "#43333b"] : o.estado === "completado" && o.con_incidencia ? EST.terminado_incidencia : EST[o.estado] || [o.estado || "", "#e5dccf", "#43333b"], t = o.tiendas || {};
    return fila("pedidos.html?anyo=" + o.anyo + "&orden=" + o.orden, "📋", o.anyo + "/" + o.orden + " · " + (marcar(o.nombre_cli, ts) || "Sin nombre"),
      [t.nombre || t.nombre_comercial ? "🏬 " + esc(t.nombre_comercial || t.nombre) : "", o.num_pedido ? "Ref. " + marcar(o.num_pedido, ts) : "", [o.domicilio_cli, o.localidad_cli].filter(Boolean).map(x => marcar(x, ts)).join(", "), [o.telefono_cli, o.telefono2_cli].filter(Boolean).map(esc).join(" / ")].filter(Boolean).join(" · "),
      '<u style="background:' + e[1] + ";color:" + e[2] + '">' + esc(e[0]) + "</u><br>" + (o.fecha_montaje ? "Montada el " + fd(o.fecha_montaje) : o.fecha_prev_montaje ? "Montaje el " + fd(o.fecha_prev_montaje) : ""), o.anyo + "/" + o.orden);
  }
  function pantallas(q) {
    const ts = llano(q).split(/[^a-z0-9]+/).filter(Boolean).map(raiz); if (!ts.length) return [];
    const l = (window.ALMMA_MENU ? window.ALMMA_MENU(st).flatMap(g => g.ps.map(x => A(x.ico, x.t, x.d, x.p, g.t))) : []).concat(window.ALMMA_APARTADOS(st)), v = new Set();
    const tit = x => ts.every(t => llano(x.t).includes(t));
    return l.filter(x => ts.every(t => llano(x.t + " " + x.d + " " + x.claves).includes(t)) && !v.has(x.href + x.t) && v.add(x.href + x.t)).sort((a, b) => tit(b) - tit(a)).slice(0, 6);
  }
  const resaltar = i => { const l = [...caja.querySelectorAll("a.f")]; l.forEach(a => a.classList.remove("on")); if (!l.length) return; const a = l[(i + l.length) % l.length]; a.classList.add("on"); a.scrollIntoView({ block: "nearest" }); };

  async function buscar(viejas) {
    clearTimeout(espera);
    const q = caja.querySelector("input").value.trim(), r = caja.querySelector(".r"), mio = ++turno;
    if (!q) { r.innerHTML = "<p>Escribe el <b>cliente</b>, el <b>teléfono</b>, el <b>número de orden</b>, la <b>referencia</b>, la <b>calle</b> o la <b>población</b>. También puedes escribir el nombre de una pantalla: tarifas, festivos, cobros…</p>"; return; }
    const f = /^(\d)\s*-\s*(20\d\d)\s*\/\s*(\d+)$/.exec(q), ent = f ? null : entender(q), ps = /[a-zñáéíóú]/i.test(q) ? pantallas(q) : [];
    const ts = llano(q).split(/[^a-z0-9]+/).filter(t => t && !SOBRAN.has(t));
    // si la palabra es el nombre de una pantalla, la pantalla va delante de las órdenes
    const delante = ps.length && ts.length && ts.map(raiz).every(t => llano(ps[0].t).split(/[^a-z0-9]+/).some(p => p.startsWith(t)));
    const hP = ps.length ? "<h3>Pantallas</h3>" + ps.map(x => fila(x.href, x.ico, esc(x.t), esc(x.d))).join("") : "";
    const pinta = (h, fin, sigue) => { if (mio !== turno || !caja) return; const s = r.scrollTop; r.innerHTML = (delante ? hP + h : h + hP) || fin || ""; r.scrollTop = viejas ? s : 0; pendiente = !!sigue; resaltar(0); };
    if (!f && !ent) return pinta("", "<p>Sigue escribiendo…</p>");
    if (!viejas) pinta("<h3>Órdenes</h3><p>Buscando…</p>", "", true);
    try {
      if (f) {
        const { data, error } = await cli.from("cabfacturas").select("anyo, serie, factura, ffactura, tiendas!tienda_id(nombre, nombre_comercial)").eq("serie", +f[1]).eq("anyo", +f[2]).eq("factura", +f[3]).maybeSingle(); if (error) throw error;
        return pinta(data ? "<h3>Facturas</h3>" + fila("factura_imprimir.html?ids=" + data.anyo + "-" + data.serie + "-" + data.factura, "🧾", "Factura " + f[1] + "-" + f[2] + "/" + f[3], esc((data.tiendas || {}).nombre_comercial || (data.tiendas || {}).nombre) + " · " + fd(data.ffactura)) : "", "<p>No hay ninguna factura con ese número.</p>");
      }
      let l = await buscarOrdenes(ent, false, cli), v = viejas || ent.todo;
      if (mio !== turno) return;
      if (!v && !l.length) v = true;   // nada reciente: se mira solo en los años anteriores
      if (v && !ent.todo) l = l.concat(await buscarOrdenes(ent, true, cli));
      const n = l.length;
      pinta(n ? "<h3>Órdenes</h3>" + l.slice(0, v ? 60 : TOPE).map(o => filaOrden(o, ts)).join("") + (n > (v ? 60 : TOPE) ? "<p>Hay más. Escribe otra palabra (el apellido, la población…) para afinar.</p>" : "") + (v ? "" : '<p><button type="button" data-v="1">Buscar también antes de ' + (new Date().getFullYear() - 2) + "</button></p>") : "", "<p>No encuentro nada con «" + esc(q) + "». Prueba con menos letras o solo con el apellido.</p>");
    } catch (e) { pinta("<p><b>No se ha podido buscar:</b> " + esc(e.message || e) + "</p>"); }
  }
  // en Órdenes, la ficha se abre ahí mismo (si no hay nada escrito sin grabar)
  async function abrirAqui(k) {
    const [a, n] = k.split("/").map(Number), { data } = await cli.from("ordenes").select("*").eq("anyo", a).eq("orden", n).maybeSingle();
    if (data) { cerrar(); window.abrirPanel(data); }
  }
  function cerrar() { if (!caja) return; clearTimeout(espera); turno++; caja.remove(); caja = null; if (foco && foco.focus) foco.focus(); }
  window.ALMMA_BUSCAR = function (cliente, permisos, texto) {
    cli = cliente; st = permisos || {};
    if (caja) return caja.querySelector("input").select();
    if (!document.getElementById("bq_css")) { const s = document.createElement("style"); s.id = "bq_css"; s.textContent = CSS; document.head.appendChild(s); }
    foco = document.activeElement; caja = document.createElement("div"); caja.id = "bq"; caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true"); caja.setAttribute("aria-label", "Buscar");
    caja.innerHTML = '<div class="v"><div class="c"><input type="search" placeholder="Cliente, teléfono, nº, referencia, calle…" aria-label="Qué buscas" autocomplete="off" spellcheck="false" enterkeyhint="go"><button type="button" data-x="1" aria-label="Cerrar">✕</button></div><div class="r" aria-live="polite"></div></div>';
    document.body.appendChild(caja);
    const inp = caja.querySelector("input"); inp.value = texto || ""; buscar(); inp.focus();
    inp.addEventListener("input", () => { clearTimeout(espera); turno++; pendiente = true; espera = setTimeout(() => buscar(), 280); });
    caja.addEventListener("click", e => {
      if (e.target === caja || e.target.closest("[data-x]")) return cerrar();
      if (e.target.closest("[data-v]")) { e.target.textContent = "Buscando…"; return buscar(true); }
      const a = e.target.closest("a.f"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (a.dataset.o && enPedidos() && typeof window.abrirPanel === "function" && !(window.almmaSinGrabar && window.almmaSinGrabar())) { e.preventDefault(); return abrirAqui(a.dataset.o); }
      setTimeout(cerrar, 0);
    });
    caja.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); return cerrar(); }
      const l = [...caja.querySelectorAll("a.f")], i = l.findIndex(a => a.classList.contains("on"));
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); resaltar(i + (e.key === "ArrowDown" ? 1 : -1)); }
      else if (e.key === "Enter" && e.target === inp) { e.preventDefault(); if (!pendiente) { if (l[i]) l[i].click(); return; }
        // aún está buscando: al acabar, si solo sale una cosa, se abre
        buscar().then(() => { const u = caja && caja.querySelectorAll("a.f"); if (u && u.length === 1) u[0].click(); }); }
    });
  };
})();
