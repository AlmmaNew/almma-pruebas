/* ALMMA · notas_hoy.js — «📌 Para hoy» en Inicio: recados de la oficina (31-12-2026, petición de Arturo; tabla notas_oficina, SQL 256).
   Solo la oficina (RLS). Lo que no se hace sigue saliendo al día siguiente; con más de 7 días, en rojo.
   Sin el SQL 256 no sale nada. Lo llama inicio.html: montarNotasHoy(client, idUsuario, delanteDe). Necesita subir_archivos.js. */
(function () {
  const CUBO = "ordenes-adjuntos", CLAVE = "almma_notas_plegadas", MAX = 25;   // MB por archivo
  const TIPOS = { doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
  const VALE = /^(application\/pdf|image\/(jpeg|png|webp|gif|heic|heif))$/;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const fecha = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
  const mas = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const dias = s => Math.round((fecha(iso(new Date())) - fecha(s)) / 86400000);
  const semana = s => fecha(s).toLocaleDateString("es-ES", { weekday: "long" });
  const larga = s => fecha(s).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const cuando = t => new Date(t).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  // urgente = el texto empieza por esta marca (sin columna aparte): sale la primera, en rojo y aunque esté plegado
  const URG = "🚨 URGENTE: ", esUrg = n => n.texto.startsWith(URG), limpio = n => esUrg(n) ? n.texto.slice(URG.length) : n.texto;
  const extDe = n => (String(n).match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();

  const CSS = `#hoy{background:#eaf5fe;border:3px solid #2c1721;border-radius:16px;overflow:hidden;margin:0 0 20px;color:#2c1721;font-size:16px;line-height:1.4}
#hoy button,#hoy .bt{font:inherit;font-size:15px;color:#2c1721;background:#fff;border:2px solid #2c1721;border-radius:10px;padding:7px 12px;cursor:pointer}
#hoy button:hover,#hoy .bt:hover{background:#dff0fd} #hoy button:disabled{opacity:.55;cursor:default}
#hoy .hcab{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;background:#8cc8f5;padding:8px 12px}
#hoy .hcab .hpl{flex:1 1 200px;display:flex;align-items:center;gap:10px;background:none;border:0;padding:4px;font-size:20px;font-weight:800;text-align:left}
#hoy .hpl small{margin-left:auto;font-size:14.5px;font-weight:500;text-decoration:underline}
#hoy .hn{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:12px 16px;border-top:1px solid #b9dbf3}
#hoy .hn.vieja{background:#fdecec} #hoy .hn>.ht{flex:1 1 320px;min-width:0;overflow-wrap:anywhere}
#hoy .hn.urg{background:#b91c1c;color:#fff;border-top:0;padding:16px} #hoy .urg .htx{font-size:21px;font-weight:700} #hoy .urg .hq,#hoy .urg .hq b,#hoy .urg .hq b.ti{color:#fff} #hoy .he{display:inline-block;background:#fff;color:#b91c1c;font-weight:800;font-size:16px;border-radius:8px;padding:3px 10px;margin:0 0 6px} #hoy .urg .hac .ok{background:#fff;color:#14532d;border-color:#fff}
#hoy form .hurg{display:flex;align-items:center;gap:8px;font-size:16px;color:#a11a1a;cursor:pointer;margin:0 0 6px} #hoy .hurg input{width:20px;height:20px;margin:0}
#hoy .htx{white-space:pre-wrap;font-size:17px} #hoy .hq{font-size:14.5px;color:#3f4a54} #hoy .hq b{color:#8a4b00} #hoy .vieja .hq b{color:#a11a1a} #hoy .hq b.ti{color:#1666a3}
#hoy .har{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px} #hoy .har button{border-width:1px;font-size:14.5px;padding:5px 10px;max-width:100%;overflow-wrap:anywhere;text-align:left}
#hoy .hac{display:flex;flex-wrap:wrap;gap:6px} #hoy .hac .ok{background:#15803d;border-color:#15803d;color:#fff;font-weight:700} #hoy .hac .su{border-color:#7f9db3}
#hoy .hpie{display:flex;flex-wrap:wrap;gap:4px 18px;padding:8px 16px;border-top:1px solid #b9dbf3} #hoy .hpie button{border:0;background:none;padding:4px 0;color:#1666a3;font-weight:700;text-decoration:underline}
#hoy form{padding:14px 16px;border-top:1px solid #b9dbf3;background:#f6fbff} #hoy form label{display:block;font-weight:700;font-size:15px;margin:0 0 3px}
#hoy textarea,#hoy select,#hoy input[type=date]{font:inherit;width:100%;border:2px solid #8a8064;border-radius:10px;padding:9px 11px;background:#fff;color:#2c1721} #hoy textarea{min-height:62px;resize:vertical}
#hoy .hf{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0} #hoy .hf>div{flex:1 1 200px} #hoy .herr{color:#a11a1a;font-weight:700;min-height:0} #hoy .hg{background:#2c1721!important;color:#fff!important;font-weight:700}
#hoy .htit{padding:10px 16px 6px;border-top:1px solid #b9dbf3;font-weight:800;background:#d3eafb} #hoy [hidden]{display:none!important}
@media print{#hoy{display:none}}`;

  window.montarNotasHoy = async function (client, yo, delanteDe) {
    let notas = [], gente = new Map(), ver = "", hechas = [], leido = 0, edita = null, archivos = [], ocupado = false, vacia = false;
    const caja = document.createElement("section"); caja.id = "hoy"; caja.setAttribute("aria-label", "Para hoy");
    const $ = s => caja.querySelector(s);
    const nombre = id => id === yo ? "ti" : (gente.get(id) || {}).nombre || "alguien";
    const plegada = () => { try { return localStorage.getItem(CLAVE) === "1"; } catch (e) { return false; } };
    const avisa = t => { const e = $(".hmsg"); e.textContent = t || ""; e.hidden = !t; };

    async function leer() {
      const { data, error } = await client.from("notas_oficina").select("*").is("hecha_at", null).order("dia").order("creado_at").limit(500);
      if (error) return error;
      notas = data || []; leido = Date.now(); return null;
    }
    const [falla, st] = await Promise.all([leer(), client.from("staff").select("user_id, nombre, baja_at, solo_montajes, solo_deca")]);
    if (falla) { console.warn("para hoy:", falla.message); return; }   // sin el SQL 256
    (st.data || []).forEach(x => gente.set(x.user_id, x));
    const elegibles = [...gente.values()].filter(x => !x.baja_at && !x.solo_montajes && !x.solo_deca && x.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

    const css = document.createElement("style"); css.textContent = CSS; document.head.appendChild(css);
    caja.innerHTML = '<div class="hcab"><button type="button" class="hpl" aria-controls="hoy_c"><span class="hti"></span><small></small></button><button type="button" class="hmas">➕ Dejar una nota</button></div>' +
      '<div class="hq hmsg" style="padding:8px 16px" aria-live="polite" hidden></div>' +
      '<form hidden novalidate><label for="hoy_t">¿Qué hay que hacer?</label><textarea id="hoy_t" maxlength="980" aria-describedby="hoy_e"></textarea>' +
      '<div class="hf"><div><label for="hoy_d">¿Para cuándo?</label><select id="hoy_d"></select><input type="date" id="hoy_f" aria-label="Día" style="margin-top:6px" hidden></div>' +
      '<div><label for="hoy_p">¿Para quién?</label><select id="hoy_p"></select></div></div><label class="hurg"><input type="checkbox" id="hoy_u"> 🚨 Es urgente (sale la primera y en rojo)</label><div class="har hsub"></div><div class="herr" id="hoy_e" aria-live="polite"></div>' +
      '<div class="hac" style="margin-top:8px"><label class="bt" style="margin:0;font-weight:400" tabindex="0" role="button">📎 Añadir archivo<input type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*"></label>' +
      '<button type="submit" class="hg">💾 Guardar la nota</button><button type="button" class="hno">Cancelar</button></div></form><div id="hoy_c"></div>';
    delanteDe.before(caja);
    $("#hoy_p").innerHTML = '<option value="">Toda la oficina</option>' + elegibles.map(x => '<option value="' + esc(x.user_id) + '">' + esc(x.nombre) + (x.user_id === yo ? " (yo)" : "") + '</option>').join("");

    const botones = n => '<div class="har">' + (n.archivos || []).map((a, i) => '<button type="button" data-a="ver" data-id="' + n.id + '" data-i="' + i + '">📄 ' + esc(a.nombre) + '</button>').join("") + '</div>';
    function fila(n, tipo) {
      const d = dias(n.dia), urg = esUrg(n), vieja = tipo === "hoy" && d > 7 && !urg;
      const quien = (n.creado_por === yo ? "Tuya" : "De " + esc(nombre(n.creado_por))) + ", para " + (n.para_user ? (n.para_user === yo ? '<b class="ti">ti</b>' : esc(nombre(n.para_user))) : "toda la oficina");
      const plazo = tipo === "luego" ? " · <b>" + esc(larga(n.dia)) + "</b>" : tipo === "hechas" ? " · " + (n.quitada ? "🗑 Quitada" : "✔ Hecha") + " por " + esc(nombre(n.hecha_por)) + ", " + esc(cuando(n.hecha_at))
        : d <= 0 ? "" : vieja ? " · <b>lleva " + d + " días: hacerla o quitarla</b>" : " · <b>pendiente desde " + (d === 1 ? "ayer" : "el " + esc(semana(n.dia))) + "</b>";
      const b = (a, t, c) => '<button type="button" class="' + c + '" data-a="' + a + '" data-id="' + n.id + '">' + t + '</button>';
      return '<div class="hn' + (vieja ? " vieja" : urg && tipo !== "hechas" ? " urg" : "") + '"><div class="ht">' + (urg ? '<div class="he">🚨 URGENTE</div>' : "") + '<div class="htx">' + esc(limpio(n)) + '</div>' + ((n.archivos || []).length ? botones(n) : "") + '<div class="hq">' + quien + plazo + '</div></div><div class="hac">' +
        (tipo === "hechas" ? b("vuelve", "↩ Volver a ponerla", "su") : b("ok", "✔ Hecho", "ok") + (n.creado_por === yo ? b("edita", "✎ Cambiar", "su") : "") + b("quita", "🗑 Quitar", "su")) + '</div></div>';
    }
    function pinta() {
      const hoy = iso(new Date()), de = notas.filter(n => n.dia <= hoy).sort((a, b) => esUrg(b) - esUrg(a)), urg = de.filter(esUrg), luego = notas.filter(n => n.dia > hoy), pl = de.length ? plegada() : !vacia;   // sin nada pendiente, una sola línea
      caja.classList.toggle("sin", !de.length);
      $(".hti").textContent = de.length ? "📌 Para hoy (" + de.length + ")" + (urg.length ? " · 🚨 " + urg.length + (urg.length > 1 ? " urgentes" : " urgente") : "") : "📌 Para hoy: nada pendiente";
      $(".hpl small").textContent = pl ? "Ver" : "Plegar"; $(".hpl").setAttribute("aria-expanded", String(!pl));
      const c = $("#hoy_c"); c.hidden = pl && !urg.length;
      if (pl) { c.innerHTML = urg.map(n => fila(n, "hoy")).join(""); return; }   // plegado: lo urgente sigue a la vista
      const enl = (v, t) => '<button type="button" data-a="lista" data-v="' + v + '" aria-expanded="' + (ver === v) + '">' + t + '</button>';
      c.innerHTML = de.map(n => fila(n, "hoy")).join("") +
        '<div class="hpie">' + (luego.length ? enl("luego", (ver === "luego" ? "Esconder" : "Ver") + " las de más adelante (" + luego.length + ")") : "") + enl("hechas", (ver === "hechas" ? "Esconder" : "Ver") + " las hechas") + '</div>' +
        (ver === "luego" && luego.length ? '<div class="htit">Más adelante</div>' + luego.map(n => fila(n, "luego")).join("") : "") +
        (ver === "hechas" ? '<div class="htit">Hechas y quitadas en los últimos 30 días</div>' + (hechas.map(n => fila(n, "hechas")).join("") || '<div class="hn hq">Ninguna todavía.</div>') : "");
    }
    async function leerHechas() {
      const { data, error } = await client.from("notas_oficina").select("*").gte("hecha_at", new Date(Date.now() - 30 * 86400000).toISOString()).order("hecha_at", { ascending: false }).limit(100);
      if (error) avisa("No se han podido leer: " + error.message); else hechas = data || [];
    }
    async function repasa() { const e = await leer(); if (ver === "hechas") await leerHechas(); pinta(); if (e) avisa("⚠ No se ha podido leer la lista: " + e.message); }

    function pintaSub() { $(".hsub").innerHTML = archivos.map((f, i) => '<button type="button" data-a="fuera" data-i="' + i + '" title="Quitar este archivo">📎 ' + esc(f.name) + ' ✕</button>').join(""); }
    function abre(n) {
      edita = n || null; archivos = []; pintaSub(); avisa(""); $("#hoy_e").textContent = "";
      const h = iso(new Date()), m = mas(1), dia = n ? n.dia : h;
      $("#hoy_d").innerHTML = '<option value="' + h + '">Hoy</option><option value="' + m + '">Mañana, ' + semana(m) + '</option><option value="otro">Elegir día…</option>';
      $("#hoy_d").value = dia === h || dia === m ? dia : "otro"; $("#hoy_f").value = dia; $("#hoy_f").hidden = $("#hoy_d").value !== "otro";
      $("#hoy_t").value = n ? limpio(n) : ""; $("#hoy_u").checked = !!n && esUrg(n); $("#hoy_p").value = n && n.para_user || ""; if ($("#hoy_p").selectedIndex < 0) $("#hoy_p").value = "";
      $("form").hidden = false; $("#hoy_t").focus();
    }
    const cierra = () => { $("form").hidden = true; edita = null; archivos = []; $("#hoy_t").value = ""; $("#hoy_u").checked = false; };
    const aMedias = () => !$("form").hidden && ($("#hoy_t").value.trim() !== (edita ? limpio(edita) : "") || $("#hoy_u").checked !== (!!edita && esUrg(edita)) || archivos.length);

    async function guarda() {
      const texto = $("#hoy_t").value.trim(), dia = $("#hoy_d").value === "otro" ? $("#hoy_f").value : $("#hoy_d").value, er = $("#hoy_e");
      if (!texto) { er.textContent = "Escribe qué hay que hacer."; $("#hoy_t").focus(); return; }
      if (!dia) { er.textContent = "Elige el día."; return; }
      if (dia < iso(new Date()) && !(edita && edita.dia === dia)) { er.textContent = "Ese día ya ha pasado."; return; }
      if (((edita && edita.archivos) || []).length + archivos.length > 10) { er.textContent = "Como mucho, 10 archivos por nota."; return; }
      const id = edita ? edita.id : crypto.randomUUID(), subidos = [], g = $(".hg"); ocupado = g.disabled = true; er.textContent = "";
      try {
        for (const [i, f] of archivos.entries()) {
          g.textContent = "Subiendo " + (i + 1) + " de " + archivos.length + "…";
          const ruta = "0/0/notas/" + id + "/" + crypto.randomUUID() + "." + f.ext;
          await subirArchivo(client, CUBO, ruta, f, f.tipo);
          subidos.push({ ruta, nombre: f.name.slice(0, 150), tipo: f.tipo });
        }
        const v = { texto: ($("#hoy_u").checked ? URG : "") + texto, dia, para_user: $("#hoy_p").value || null };
        const r = edita ? await client.from("notas_oficina").update({ ...v, archivos: [...(edita.archivos || []), ...subidos] }).eq("id", id).is("hecha_at", null).select("id")
          : await client.from("notas_oficina").insert({ id, ...v, archivos: subidos }).select("id");
        if (r.error) throw r.error;
        if (!r.data.length) throw new Error("alguien la acaba de cerrar");
        cierra(); if (dia > iso(new Date())) { ver = "luego"; vacia = true; } else { try { localStorage.removeItem(CLAVE); } catch (e) {} }
        await repasa(); avisa(dia > iso(new Date()) ? "✔ Guardada. Saldrá en «Para hoy» el " + larga(dia) + "." : "✔ Nota guardada.");
      } catch (e) {
        if (subidos.length) client.storage.from(CUBO).remove(subidos.map(x => x.ruta));
        er.textContent = "No se ha guardado: " + (e.message || e);
      } finally { ocupado = g.disabled = false; g.textContent = "💾 Guardar la nota"; }
    }
    async function cambia(n, v, bien, boton) {
      boton.disabled = true;
      let q = client.from("notas_oficina").update(v).eq("id", n.id); q = v.hecha_at ? q.is("hecha_at", null) : q.not("hecha_at", "is", null);
      const { data, error } = await q.select("id");
      if (error) { boton.disabled = false; avisa("⚠ No se ha guardado: " + error.message); return; }
      await repasa(); avisa(data.length ? bien : "Ya la había cambiado otra persona. La lista está al día.");
    }
    async function abreArchivo(a) {
      const verlo = VALE.test(a.tipo || "") && !/hei[cf]/.test(a.tipo), w = verlo ? window.open("", "_blank") : null;   // la ventana, antes de esperar: si no, el navegador la bloquea
      const { data, error } = await client.storage.from(CUBO).createSignedUrl(a.ruta, 3600, verlo ? {} : { download: a.nombre });
      if (error) { if (w) w.close(); avisa("⚠ No se ha podido abrir el archivo: " + error.message); return; }
      if (w) { w.opener = null; w.location.replace(data.signedUrl); } else location.href = data.signedUrl;
    }

    caja.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b || ocupado) return;
      if (b.classList.contains("hpl") && caja.classList.contains("sin")) { vacia = !vacia; pinta(); return; }
      if (b.classList.contains("hpl")) { try { localStorage.setItem(CLAVE, plegada() ? "0" : "1"); } catch (x) {} pinta(); return; }
      if (b.classList.contains("hmas")) { if ($("form").hidden) abre(); else $("#hoy_t").focus(); return; }
      if (b.classList.contains("hno")) { cierra(); return; }
      const a = b.dataset.a; if (!a) return;
      if (a === "fuera") { archivos.splice(+b.dataset.i, 1); pintaSub(); return; }
      if (a === "lista") { ver = ver === b.dataset.v ? "" : b.dataset.v; if (ver === "hechas") await leerHechas(); pinta(); return; }
      const n = [...notas, ...hechas].find(x => x.id === b.dataset.id); if (!n) return;
      if (a === "ver") abreArchivo(n.archivos[+b.dataset.i]);
      if (a === "edita") { if (!aMedias() || confirm("Tienes otra nota a medias. ¿La dejas sin guardar?")) { abre(n); $("form").scrollIntoView({ block: "nearest" }); } }
      if (a === "ok") cambia(n, { hecha_at: new Date().toISOString() }, "✔ Hecha. Queda apuntado que la has hecho tú.", b);
      if (a === "quita" && confirm("¿Quitar esta nota sin hacerla?\n\n" + n.texto)) cambia(n, { hecha_at: new Date().toISOString(), quitada: true }, "🗑 Quitada. Está en «Ver las hechas» por si hay que volver a ponerla.", b);
      if (a === "vuelve") cambia(n, { hecha_at: null }, "↩ Vuelve a estar pendiente.", b);
    });
    $("form").addEventListener("submit", e => { e.preventDefault(); if (!ocupado) guarda(); });
    $("#hoy_t").addEventListener("input", () => $("#hoy_e").textContent = "");
    $("#hoy_d").addEventListener("change", e => { $("#hoy_f").hidden = e.target.value !== "otro"; });
    const sube = $("input[type=file]");
    sube.closest("label").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sube.click(); } });
    sube.addEventListener("change", () => {
      const no = [];
      [...sube.files].forEach(f => {
        const ext = extDe(f.name), t = TIPOS[ext] || tipoArchivo(f);
        if (!TIPOS[ext] && !VALE.test(t)) { no.push(f.name + " (solo PDF, fotos, Word, Excel o PowerPoint)"); return; }
        if (f.size > MAX * 1048576) { no.push(f.name + " (pesa más de " + MAX + " MB)"); return; }
        f.tipo = t; f.ext = TIPOS[ext] ? ext : extArchivo(f); archivos.push(f);
      });
      sube.value = ""; pintaSub(); $("#hoy_e").textContent = no.length ? "No se puede añadir: " + no.join(", ") : "";
    });
    // al volver a la pestaña se mira si hay algo nuevo (lo escrito a medias no se toca: va aparte de la lista)
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !ocupado && Date.now() - leido > 30000) repasa(); });
    addEventListener("beforeunload", e => { if (aMedias()) e.preventDefault(); });
    pinta();
  };
})();
