/* ALMMA · lo que ve la TIENDA de sus devoluciones a fábrica (SQL 253). Lo usan tienda.html (pestaña) y orden_tienda.html (recuadro).
   Está OCULTO hasta que un administrador lo active en Devoluciones → ⚙ Plazos y tiendas: lo decide la base de datos (mis_devoluciones().visible).
   La tienda solo mira: no puede cambiar nada, y no ve el DNI ni la matrícula de quien recoge. */
(function () {
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fd = d => d ? String(d).slice(0, 10).split("-").reverse().join("/") : "";
  const num = v => String(Math.round(Number(v) * 100) / 100).replace(".", ",");
  const MOT = { roto: "Rota o golpeada", defecto: "Con defecto", cambio: "Cambio por otra", equivocado: "Vino equivocada", cortesia: "De cortesía o prestada", otro: "" };
  const st = document.createElement("style");
  st.textContent = ".dvt{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;border:1px solid #e5dccf;border-left:6px solid #a3949b;border-radius:10px;background:#fff;padding:12px 14px;margin-top:8px;font-size:14px;line-height:1.45}.dvt.almacen{border-left-color:#f59e0b}.dvt.salida{border-left-color:#15803d}.dvt.por_traer{border-left-color:#7c3aed}" +
    ".dvt .a{flex:2 1 260px;min-width:0;overflow-wrap:anywhere}.dvt .b{flex:1 1 220px}.dvt b.q{font-size:15px}.dvt .g{color:#5b6475;font-size:13px}.dvt .e{display:inline-block;border-radius:7px;padding:2px 9px;font-weight:700;font-size:13px;background:#e5dccf;color:#43333b}.dvt.almacen .e{background:#ffedd5;color:#9a3412}.dvt.salida .e{background:#dcfce7;color:#166534}.dvt.por_traer .e{background:#f3e8ff;color:#6b21a8}" +
    ".dvt .f{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.dvt .f img{width:72px;height:62px;object-fit:cover;border-radius:7px;border:1px solid #e5dccf;display:block}";
  document.head.appendChild(st);
  const EST = { por_traer: "Pendiente de traer al almacén", almacen: "En el almacén de ALMMA", salida: "Devuelta a la fábrica", tirada: "Tirada" };
  // null = la tienda no lo ve (o no se ha podido cargar)
  window.devolucionesTienda = async function (client, anyo, orden) {
    const { data, error } = await client.rpc("mis_devoluciones", { p_anyo: anyo || null, p_orden: orden || null });
    if (error || !data || !data.visible) { if (error) console.warn("devoluciones:", error.message); return null; }
    const rutas = [...new Set(data.lista.flatMap(d => d.fotos))], url = {};
    for (let i = 0; i < rutas.length; i += 100) { const r = await client.storage.from("ordenes-adjuntos").createSignedUrls(rutas.slice(i, i + 100), 14400); (r.data || []).forEach(x => { if (x.signedUrl) url[x.path] = x.signedUrl; }); }
    data.lista.forEach(d => d.fotos = d.fotos.map(f => url[f]).filter(Boolean));
    return data.lista;
  };
  window.htmlDevolucionTienda = (d, conPedido) => '<div class="dvt ' + esc(d.estado) + '"><div class="a"><b class="q">' + num(d.cantidad) + " × " + esc(d.descripcion) + '</b><div class="g">' +
    [conPedido && d.orden ? '<a href="orden_tienda.html?anyo=' + d.anyo + "&orden=" + d.orden + '">Pedido ' + d.anyo + "/" + d.orden + "</a>" : "", conPedido && esc(d.cliente), conPedido && d.referencia && "Ref. " + esc(d.referencia), d.fabricante && "🏭 " + esc(d.fabricante)].filter(Boolean).join(" · ") + "</div>" +
    '<div class="g">' + [d.incidencia ? "<b>⚠ De una incidencia</b>" : "", MOT[d.motivo]].filter(Boolean).join(" · ") + "</div>" + (d.incidencia_texto ? '<div class="g">«' + esc(d.incidencia_texto) + "»</div>" : "") +
    (d.fotos.length ? '<div class="f">' + d.fotos.map(u => '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="Foto de la mercancía"></a>').join("") + "</div>" : "") + "</div>" +
    '<div class="b"><span class="e">' + EST[d.estado] + '</span><div class="g">' +
    (d.estado === "almacen" ? "Desde el " + fd(d.entrada_at) + "<br>Si no se recoge, se podrá tirar desde el <b>" + fd(d.tirar_desde) + "</b>" : d.estado === "salida" ? "Salió el " + fd(d.salida_at) + (d.recoge ? "<br>La recogió " + esc(d.recoge) : "") : d.estado === "tirada" ? "El " + fd(d.tirada_at) : "") + "</div>" +
    (d.albaran_id ? '<a href="devolucion_albaran.html?ids=' + d.albaran_id + '" target="_blank" rel="noopener">📄 Albarán ' + esc(d.albaran) + "</a>" : "") + "</div></div>";
})();
