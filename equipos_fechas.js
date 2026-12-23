/* ALMMA · quién va en cada equipo cada día (23-12-2026, SQL 217). Lo usan agenda.html y planificar.html.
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
  }
};
