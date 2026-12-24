/* ALMMA · quién va en cada equipo cada día (23-12-2026, SQL 217). Lo usan agenda.html, planificar.html y pedidos.html.
   El equipo es fijo y sus personas cambian por fechas (tabla equipos_personas): un cambio con «hasta» es temporal y manda sobre el fijo.
   Misma regla que equipo_en() de la base de datos: si se cambia una, cambiar la otra. */
const EquiposFechas = {
  cambios: [], hay: false,
  // sin el SQL 217 la tabla no existe: todo sigue con equipos_montaje.montadores
  async cargar(client) {
    const { data, error } = await client.from("equipos_personas").select("id, equipo_id, montadores, desde, hasta, motivo, creado_at, creado_quien").is("anulado_at", null).order("creado_at", { ascending: false }).limit(1000);
    this.hay = !error; this.cambios = data || [];
  },
  en(equipo, dia, soloFijas) {
    const l = this.cambios.filter(c => c.equipo_id === equipo.id && c.desde <= dia);   // del más nuevo al más viejo
    const t = !soloFijas && l.find(c => c.hasta && c.hasta >= dia);
    const f = l.filter(c => !c.hasta).sort((a, b) => a.desde === b.desde ? 0 : a.desde < b.desde ? 1 : -1)[0];
    return (t || f || equipo).montadores || [];
  },
  /* 👷 Quién fue la PRIMERA vez (24-12-2026): en una orden de incidencia, o en la parte pendiente de un pedido partido, el equipo que fue
     al principio, para volver a dársela a él. Se saca de la orden de la que viene (anyo_ant/orden_ant), subiendo hasta la primera.
     El programa antiguo enlazaba órdenes de cualquier manera: solo valen las de la misma tienda y, a partir de la segunda, del mismo cliente.
     Si la orden no viene de otra: quien la llevaba en su cita anterior. Devuelve { "aaaa/n": { de, hecho, propia, f, nombres, equipo, activo } }.
     Lo usan planificar.html, agenda.html y pedidos.html. Si falla, no sale y la pantalla sigue igual. */
  async iniciales(client, lista, equipos, hoy) {
    const k = (a, n) => a + "/" + n, vistas = {}, r = {}, dia = x => x ? String(x).slice(0, 10) : null;
    const nom = s => String(s || "").normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
    const igual = (a, b) => [...new Set(a)].sort().join() === [...new Set(b)].sort().join();
    const lee = async (tabla, cols, claves, extra = q => q) => {
      const anyos = {}, qs = []; [...new Set(claves)].forEach(c => { const [a, n] = c.split("/").map(Number); (anyos[a] ||= []).push(n); });
      for (const [a, l] of Object.entries(anyos)) for (let i = 0; i < l.length; i += 100) qs.push(extra(client.from(tabla).select(cols).eq("anyo", +a).in("orden", l.slice(i, i + 100))));
      return (await Promise.all(qs)).flatMap(({ data, error }) => { if (error) throw error; return data || []; });
    };
    const padre = o => o.anyo_ant && o.orden_ant ? k(o.anyo_ant, o.orden_ant) : null;
    try {
      let faltan = lista.map(o => k(o.anyo, o.orden)); if (!faltan.length) return r;
      for (let i = 0; i < 5 && faltan.length; i++) {
        const l = await lee("ordenes", "anyo, orden, anyo_ant, orden_ant, partida, tienda_id, nombre_cli, cierre_motivo, fecha_montaje, fecha_prev_montaje, ordenes_montadores(montador_id, montadores(nombre))", faltan);
        l.forEach(o => vistas[k(o.anyo, o.orden)] = o);
        faltan = l.map(padre).filter(p => p && !vistas[p]);
      }
      const origen = {};
      for (const x of lista) {
        const n = k(x.anyo, x.orden), o = vistas[n]; if (!o) continue;
        let cur = o, pasos = new Set([n]);
        for (;;) {
          const pn = padre(cur), p = pn && vistas[pn];
          if (!p || pasos.has(pn) || p.tienda_id !== o.tienda_id || (cur !== o && nom(p.nombre_cli) !== nom(o.nombre_cli))) break;
          pasos.add(pn); cur = p;
          if (p.ordenes_montadores.length && !p.cierre_motivo && (p.fecha_montaje || p.fecha_prev_montaje)) origen[n] = pn;
        }
      }
      const citas = await lee("citas_montaje", "anyo, orden, equipo_id, estado, fecha_hora, confirmado_at", lista.flatMap(x => { const n = k(x.anyo, x.orden); return [n, origen[n] || n]; }), q => q.not("confirmado_at", "is", null));
      const diaCita = c => new Date(c.fecha_hora).toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
      const ultima = (n, vale) => citas.filter(c => k(c.anyo, c.orden) === n && vale(c)).sort((a, b) => a.confirmado_at < b.confirmado_at ? 1 : -1)[0];
      for (const x of lista) {
        const n = k(x.anyo, x.orden), de = origen[n];
        if (de) {
          const o = vistas[de], ids = o.ordenes_montadores.map(m => m.montador_id), f = dia(o.fecha_montaje || o.fecha_prev_montaje);
          const c = ultima(de, c => c.estado === "confirmada");
          let e = c && equipos.find(q => q.id === c.equipo_id);
          if (e && !this.en(e, diaCita(c)).some(m => ids.includes(m))) e = null;   // al final fueron otros
          const orden = [...equipos].sort((a, b) => !!b.activo - !!a.activo);
          e = e || orden.find(q => igual(this.en(q, f), ids)) || orden.find(q => igual(this.en(q, hoy, true), ids));
          r[n] = { de, hecho: !!o.fecha_montaje, propia: false, f, nombres: o.ordenes_montadores.map(m => (m.montadores || {}).nombre || "?").sort().join(" / "), equipo: e ? e.id : null, nombreEq: e ? e.nombre : "", activo: !!(e && e.activo) };
        } else {   // la misma orden, que ya tuvo una cita y hay que volver
          const c = ultima(n, c => diaCita(c) < hoy), e = c && equipos.find(q => q.id === c.equipo_id);
          if (e) r[n] = { de: n, hecho: false, propia: true, f: diaCita(c), nombres: "", equipo: e.id, nombreEq: e.nombre, activo: !!e.activo };
        }
      }
    } catch (e) { console.warn("equipo inicial:", e.message); }
    return r;
  },
  // «La primera vez fue: Equipo 1 · LUIS / PEPE (3/12, orden 2026/10)». Texto sin limpiar: pintarlo con esc()
  txtInicial(i) {
    const cl = s => s.split("/").map(x => x.trim().toLowerCase()).sort().join("/"), rep = i.nombreEq && cl(i.nombreEq) === cl(i.nombres);
    return (i.propia ? "La vez anterior la llevaba: " : i.hecho ? "La primera vez fue: " : "La otra parte la lleva: ") + [i.nombreEq, rep ? "" : i.nombres].filter(Boolean).join(" · ") +
      " (" + (i.f ? +i.f.slice(8) + "/" + +i.f.slice(5, 7) : "") + (i.propia ? "" : ", orden " + i.de) + ")" + (i.nombreEq && !i.activo ? ". Ese equipo ya no está activo" : "");
  }
};
