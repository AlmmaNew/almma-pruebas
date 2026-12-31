/* ALMMA · recibir.js — lo que falta por recibir de una orden y «✔ Ha llegado todo» (31-12-2026, petición de Arturo).
   Lo usan la ficha de la orden (pedidos.html, pestaña Líneas) y Rutas (rutas.html: marca en la lista, aviso al sacar la hoja y «SIN RECIBIR» en el borrador).
   OJO: una línea está recibida si tiene recibido_at O recibido = 'S' (las hay de las dos maneras). Mirar solo una da avisos falsos. */
(function () {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const recibida = l => !!l.recibido_at || l.recibido === "S";
  const pendiente = l => (l.tipolinea ?? 1) === 1 && !recibida(l);
  // no hay que cargarlo: lo ya entregado, lo que se lleva el cliente, y trabajos o acabados apuntados como mercancía
  const NO_CUENTA = /(?<!\bno )\bentregad[oa]s?\b|\bse l[oa]s? llevan? (el|la) client|^\s*(retirar|recoger|repasar|acabados?)\b/i;
  const falta = l => pendiente(l) && !NO_CUENTA.test(l.descripcion || "");
  const linea = l => esc((l.cantidad ?? 1) + " × " + (l.descripcion || "sin descripción"));
  const BT = "font:inherit;font-size:15px;padding:9px 14px;border-radius:9px;cursor:pointer;border:1px solid #cdc0b3;background:#fff;color:#231219;";

  function ventana(html) {
    const f = document.createElement("div"); f.className = "emergente"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true");
    f.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto;color:#231219;font-size:15px;line-height:1.4";
    f.innerHTML = '<div style="background:#fff;border-radius:12px;max-width:680px;width:100%;box-sizing:border-box;padding:18px;margin:auto 0">' + html + "</div>";
    document.body.appendChild(f); return f;
  }

  // enseña lo que se va a marcar (con casillas) y lo marca. Devuelve las líneas marcadas, o null si se cancela
  function haLlegado(client, o, lineas) {
    const pend = lineas.filter(pendiente);
    return new Promise(resolve => {
      const f = ventana('<h3 style="margin:0 0 6px">✔ Ha llegado todo · ' + o.anyo + "/" + o.orden + "</h3>" + (o.nombre_cli ? "<div><b>" + esc(o.nombre_cli) + "</b></div>" : "") +
        '<p style="margin:6px 0 10px">Se marca como recibido en el almacén. <b>Quita la marca de lo que no esté.</b></p>' +
        pend.map(l => '<label style="display:flex;gap:10px;padding:8px 4px;border-top:1px solid #eadfce;cursor:pointer"><input type="checkbox" checked value="' + l.linea + '" style="width:20px;height:20px;flex:none"><span>' + linea(l) + "</span></label>").join("") +
        '<div class="err" style="color:#a11a1a;font-weight:700"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button type="button" data-ok style="' + BT + 'background:#15803d;border-color:#15803d;color:#fff;font-weight:700"></button><button type="button" data-no style="' + BT + '">Cancelar</button></div>');
      const ok = f.querySelector("[data-ok]"), marcadas = () => [...f.querySelectorAll("input:checked")].map(x => +x.value);
      const pinta = () => { const n = marcadas().length; ok.textContent = "✔ Marcar " + n + (n === 1 ? " artículo" : " artículos") + " como recibido" + (n === 1 ? "" : "s"); ok.disabled = !n; ok.style.opacity = n ? 1 : .5; };
      pinta(); f.onchange = pinta; ok.focus();
      const fin = r => { f.remove(); resolve(r); };
      f.onkeydown = e => { if (e.key === "Escape") { e.stopPropagation(); fin(null); } };
      f.querySelector("[data-no]").onclick = () => fin(null);
      ok.onclick = async () => {
        const nums = marcadas(); ok.disabled = true;
        const { data: { session } } = await client.auth.getSession(), uid = session && session.user.id;
        const { data, error } = await client.from("linorden").update({ recibido: "S", recibido_at: new Date().toISOString(), recibido_por: uid })
          .eq("anyo", o.anyo).eq("orden", o.orden).in("linea", nums).is("recibido_at", null).select("linea");
        if (error) { f.querySelector(".err").textContent = "No se pudo marcar: " + error.message; pinta(); return; }
        const hechas = pend.filter(l => (data || []).some(d => d.linea === l.linea));
        if (hechas.length) {
          const r = await client.from("llamadas_orden").insert({ anyo: o.anyo, orden: o.orden, notas: "📦 Marcado como recibido con «Ha llegado todo»: " + hechas.map(l => (l.cantidad ?? 1) + " × " + (l.descripcion || "")).join("; ").slice(0, 900), creado_por: uid });
          if (r.error) console.warn("no se pudo apuntar en Llamadas:", r.error.message);
        }
        fin(hechas.map(l => l.linea));
      };
    });
  }

  // aviso antes de sacar la hoja de carga. ords = [{anyo, orden, nombre_cli, horamont, linorden}]. true = sacar la hoja; false = cancelar
  function avisoHoja(client, ords) {
    const con = ords.filter(o => o.linorden.some(falta));
    if (!con.length) return Promise.resolve(true);
    return new Promise(resolve => {
      const f = ventana(""), caja = f.firstChild;
      const fin = r => { f.remove(); resolve(r); };
      const pinta = () => {
        const q = con.filter(o => o.linorden.some(falta));
        caja.innerHTML = '<h3 style="margin:0 0 6px;color:' + (q.length ? "#a11a1a" : "#15803d") + '">' + (q.length ? "⚠ En este camión hay mercancía sin recibir" : "✔ Ya está todo recibido") + "</h3>" +
          (q.length ? '<p style="margin:0 0 10px">No consta que haya llegado al almacén. Míralo antes de que salga el camión.</p>' : "") +
          q.map(o => { const l = o.linorden.filter(falta), i = con.indexOf(o); return '<div style="border:1px solid #f0b4b4;border-left:6px solid #c81e1e;background:#fdf1f1;border-radius:9px;padding:10px 12px;margin-bottom:8px"><b>' + esc(o.horamont || "sin hora") + " · " + o.anyo + "/" + o.orden + " · " + esc(o.nombre_cli || "") + "</b>" +
            '<ul style="margin:4px 0 8px;padding-left:20px">' + l.slice(0, 8).map(x => "<li>" + linea(x) + "</li>").join("") + (l.length > 8 ? "<li>y " + (l.length - 8) + " más</li>" : "") + "</ul>" +
            '<button type="button" data-i="' + i + '" style="' + BT + 'padding:6px 12px;border-color:#15803d;color:#14532d;font-weight:700">✔ Sí está, marcarlo recibido</button></div>'; }).join("") +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" data-ok style="' + BT + 'background:#1666a3;border-color:#1666a3;color:#fff;font-weight:700">' + (q.length ? "Sacar la hoja igualmente" : "Sacar la hoja") + '</button><button type="button" data-no style="' + BT + '">Cancelar</button></div>';
        caja.querySelector(q.length ? "[data-no]" : "[data-ok]").focus();
      };
      pinta();
      f.onkeydown = e => { if (e.key === "Escape") fin(false); };
      f.onclick = async e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.hasAttribute("data-ok")) return fin(true);
        if (b.hasAttribute("data-no")) return fin(false);
        const o = con[+b.dataset.i], r = await haLlegado(client, o, o.linorden);
        if (r) { o.linorden.forEach(l => { if (r.includes(l.linea)) l.recibido = "S"; }); pinta(); }
      };
    });
  }

  window.Recibir = { recibida, pendiente, falta, haLlegado, avisoHoja };
})();
