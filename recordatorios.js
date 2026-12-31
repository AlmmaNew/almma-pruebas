/* 🔔 Recordatorios del día antes (Arturo, 07-12-2026) — lo usan planificar.html (la lista y el envío) e inicio.html (aviso en el botón).
   El día del recordatorio = el siguiente día laborable (sin sábados, domingos ni festivos de la tabla `festivos`): el viernes se recuerda
   lo del lunes. Entran las órdenes con montaje previsto ese día, sin montar ni cerrar (menos las de las tiendas que planifican ellas: Menut).
   Un recordatorio enviado se apunta en `llamadas_orden` con notas que empiezan por RECORD_PREFIJO + la fecha: así no hace falta SQL. */
const RECORD_PREFIJO = "🔔 Recordatorio de la cita del ";
const RECORD_TIENDAS_FUERA = /menut/i;   // igual que TIENDAS_PLANIFICAN_ELLAS de planificar.html
const recIso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const recFechaTxt = f => f.slice(8, 10) + "/" + f.slice(5, 7) + "/" + f.slice(0, 4);   // 2026-12-09 → 09/12/2026 (va en la nota de Llamadas)
// siguiente día laborable después de «desde» (aaaa-mm-dd; por defecto hoy)
async function diaRecordatorio(client, desde) {
  const d = desde ? new Date(desde + "T12:00:00") : new Date();
  const hasta = new Date(d); hasta.setDate(hasta.getDate() + 20);
  let fest = new Set();
  try { const { data } = await client.from("festivos").select("fecha").gt("fecha", recIso(d)).lte("fecha", recIso(hasta)); fest = new Set((data || []).map(x => x.fecha)); } catch (e) {}
  for (let i = 0; i < 20; i++) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6 && !fest.has(recIso(d))) return recIso(d);
  }
  return recIso(d);
}
// órdenes de ese día y cuáles ya tienen recordatorio apuntado: { ordenes: [{anyo, orden, ...}], enviados: Map("aaaa/n" → {canal, fecha}) }
async function recordatoriosDe(client, fecha) {
  const sig = new Date(fecha + "T12:00:00"); sig.setDate(sig.getDate() + 1);
  const { data, error } = await client.from("ordenes").select("anyo, orden, estado, horamont, viaje, tienda_id, tiendas(nombre, nombre_comercial)")
    .gte("fecha_prev_montaje", fecha).lt("fecha_prev_montaje", recIso(sig)).is("fecha_montaje", null).is("cierre_motivo", null)
    .not("estado", "in", "(completado,terminado_incidencia)");
  if (error) throw error;
  const ordenes = (data || []).filter(o => !RECORD_TIENDAS_FUERA.test(((o.tiendas || {}).nombre || "") + " " + ((o.tiendas || {}).nombre_comercial || "")));
  const enviados = new Map();
  if (ordenes.length) {
    const desde = new Date(); desde.setDate(desde.getDate() - 10);
    const { data: ll } = await client.from("llamadas_orden").select("anyo, orden, canal, fecha, notas")
      .like("notas", RECORD_PREFIJO + recFechaTxt(fecha) + "%").gte("fecha", desde.toISOString())
      .in("orden", [...new Set(ordenes.map(o => o.orden))]);
    (ll || []).forEach(l => { const n = l.anyo + "/" + l.orden; if (ordenes.some(o => o.anyo + "/" + o.orden === n) && !enviados.has(n)) enviados.set(n, { canal: l.canal, fecha: l.fecha }); });
  }
  // las que van juntas (SQL 262) llevan un solo recordatorio: enviado en una, vale para todas; «sinEnviar» cuenta viajes, no órdenes
  ordenes.forEach(o => { const n = o.anyo + "/" + o.orden; if (o.viaje && enviados.has(n)) ordenes.filter(x => x.viaje === o.viaje).forEach(x => { const k = x.anyo + "/" + x.orden; if (!enviados.has(k)) enviados.set(k, enviados.get(n)); }); });
  const sinEnviar = new Set(ordenes.filter(o => !enviados.has(o.anyo + "/" + o.orden)).map(o => o.viaje || o.anyo + "/" + o.orden)).size;
  return { fecha, ordenes, enviados, sinEnviar };
}
