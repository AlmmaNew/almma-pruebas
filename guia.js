/* ALMMA · guías y diagramas solo con usuario (01-01-2027, petición de Arturo).
   Las páginas ayuda*.html y flujo*.html están vacías: el texto está en la base de datos (tabla guias, SQL 263), que decide quién
   lo lee. Los originales se editan en la carpeta guias/ del repositorio privado y se suben desde Administración → Control del sistema.
   NO volver a poner el texto en la raíz: esos ficheros van al repositorio público. */
(async function () {
  const clave = (location.pathname.split("/").pop() || "").replace(/\.html$/, ""), caja = document.getElementById("guia");
  const di = (t, boton) => { caja.innerHTML = "<p>" + t + "</p>" + (boton || '<button onclick="location.reload()">Volver a intentarlo</button>') + '<p><a href="inicio.html">← Volver al inicio</a></p>'; };
  const client = supabase.createClient("https://gdwrbhcklpemxseudchu.supabase.co","eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdkd3JiaGNrbHBlbXhzZXVkY2h1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMzAzNjYsImV4cCI6MjExMTgwNjM2Nn0.p-TuVZbvDFs4WcYtzMXnzBIxidwH5fNpW_K76vjhBJ0");
  const { data: { session } } = await client.auth.getSession();
  if (!session) { if (window.haySesionGuardada && haySesionGuardada()) di("📵 No hay conexión suficiente para abrir la guía."); else irAlLogin(); return; }
  const { data, error } = await client.from("guias").select("html").eq("clave", clave).maybeSingle();
  if (error) { console.error(error); di("No se ha podido abrir la guía. Comprueba la conexión."); return; }
  if (!data) {   // no es para esta persona: se le enseña la suya
    const { data: l } = await client.from("guias").select("clave"), suya = (l || []).map(x => x.clave).find(c => c !== clave && /^ayuda_/.test(c));
    if (clave === "ayuda" && suya) { location.replace(suya + ".html" + location.search); return; }
    di("🔒 Esta guía no está disponible para tu usuario.", suya ? '<button onclick="location.href=\'' + suya + '.html\'">❓ Abrir mi guía</button>' : " "); return;
  }
  const ancla = decodeURIComponent(location.hash.slice(1));
  document.open(); document.write(data.html); document.close();   // la página entera, con sus estilos y su buscador
  if (ancla) setTimeout(() => { const e = document.getElementById(ancla); if (e) e.scrollIntoView(); }, 300);
})();
