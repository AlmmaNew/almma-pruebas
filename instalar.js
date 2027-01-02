/* «💻 Guardar ALMMA en el escritorio» (02-01-2027, petición de Arturo) — solo en inicio.html.
   Una web no puede esconder la barra del navegador: se consigue instalándola como aplicación (manifest.webmanifest, display standalone),
   que deja el icono y se abre en su propia ventana. Si el navegador ofrece la instalación (beforeinstallprompt), se usa; si no, se explica cómo.
   No sale dentro de la aplicación ya instalada, en «Ver como una tienda» ni en los marcos. Se carga en el <head>: el aviso del navegador puede llegar muy pronto. */
(() => {
  const SI = "almma_instalada", NO = "almma_instalar_no";   // instalada en este navegador · «Ahora no» (fecha)
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const pon = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (app) { pon(SI, "1"); return; }
  if (top !== self || window.ALMMA_VISTA) return;

  const ua = navigator.userAgent, iphone = /iPhone|iPad/.test(ua), movil = iphone || /Android/.test(ua);
  const donde = movil ? "en la pantalla de inicio" : "en el escritorio";
  let oferta = null, fila = null;

  const estilo = `#guardar_esc{display:flex;align-items:center;gap:8px;margin:0 0 14px}
#guardar_esc button{font-family:inherit;font-size:16px;line-height:1.25;font-weight:600;min-height:44px;padding:8px 16px;border:2px solid #1f3f6b;border-radius:12px;background:#fff;color:#2c1721;cursor:pointer;text-align:left}
#guardar_esc button:hover{background:#f3ebdc} #guardar_esc .no{border-color:transparent;background:none;font-weight:400;font-size:15px;color:#65565d;text-decoration:underline}
#guardar_dlg{border:3px solid #1f3f6b;border-radius:16px;padding:20px 22px;max-width:min(520px,calc(100vw - 32px));color:#2c1721;font-size:16px;line-height:1.5} #guardar_dlg::backdrop{background:#0006}
#guardar_dlg h2{font:400 24px/1.2 Georgia,"Times New Roman",serif;margin:0 0 10px} #guardar_dlg ol{margin:0 0 14px;padding-left:22px} #guardar_dlg li{margin:6px 0}
#guardar_dlg button{font-family:inherit;font-size:16px;font-weight:600;min-height:44px;padding:8px 20px;border:0;border-radius:12px;background:#1666a3;color:#fff;cursor:pointer}`;

  function ventana(titulo, html) {
    let d = document.getElementById("guardar_dlg");
    if (!d) { d = document.createElement("dialog"); d.id = "guardar_dlg"; document.body.append(d); }
    d.innerHTML = "<h2>" + titulo + "</h2>" + html + '<button type="button">Entendido</button>';   // textos fijos de este fichero
    d.querySelector("button").onclick = () => d.close();
    if (!d.open) d.showModal();
  }
  function explica() {
    const pasos = iphone ? ["Pulsa el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).", "Elige <b>Añadir a pantalla de inicio</b>."]
      : movil ? ["Pulsa los tres puntos <b>⋮</b> de arriba.", "Elige <b>Añadir a pantalla de inicio</b> o <b>Instalar aplicación</b>."]
      : /Edg\//.test(ua) ? ["Pulsa los tres puntos <b>⋯</b> de arriba a la derecha.", "Elige <b>Aplicaciones</b> y <b>Instalar este sitio como una aplicación</b>.", "Cuando lo pregunte, marca <b>Crear acceso directo en el escritorio</b>."]
      : /Firefox\//.test(ua) ? ["Firefox no suele permitirlo. Abre <b>" + location.host + "</b> con <b>Chrome</b> o <b>Edge</b>.", "Entra con tu usuario y pulsa este mismo botón."]
      : ["Pulsa los tres puntos <b>⋮</b> de arriba a la derecha.", "Elige <b>Enviar, guardar y compartir</b> y <b>Instalar página como aplicación</b>.", "Pulsa <b>Instalar</b>."];
    ventana("Guardar ALMMA " + donde, "<p>El navegador no deja hacerlo desde el botón. Son " + pasos.length + " pasos:</p><ol><li>" + pasos.join("</li><li>") + "</li></ol><p>Si ya tienes el icono de ALMMA, ábrela desde él.</p>");
  }
  async function guardar() {
    if (!oferta) return explica();
    const o = oferta; oferta = null;   // cada oferta del navegador sirve una sola vez
    try { await o.prompt(); await o.userChoice; } catch (e) { explica(); }   // si acepta, llega «appinstalled»
  }
  function quita() { if (fila) { fila.remove(); fila = null; } }
  function ensena() {
    if (fila || Date.now() - (+lee(NO) || 0) < 30 * 864e5) return;
    const cab = document.querySelector(".cabini"); if (!cab) return;
    const s = document.createElement("style"); s.textContent = estilo; document.head.append(s);
    fila = document.createElement("div"); fila.id = "guardar_esc";
    fila.innerHTML = '<button type="button" class="si">' + (movil ? "📲" : "💻") + " Guardar ALMMA " + donde + '</button><button type="button" class="no">Ahora no</button>';
    fila.querySelector(".si").onclick = guardar;
    fila.querySelector(".no").onclick = () => { pon(NO, String(Date.now())); quita(); };
    cab.after(fila);
  }
  const listo = f => document.readyState === "loading" ? addEventListener("DOMContentLoaded", f) : f();
  // si el navegador la ofrece es que NO está instalada (aunque lo estuviera antes)
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); oferta = e; pon(SI, null); listo(ensena); });
  addEventListener("appinstalled", () => {
    pon(SI, "1"); quita();
    ventana("✔ ALMMA ya está guardada", movil ? "<p>Búscala entre los iconos del móvil y entra siempre desde ahí.</p>"
      : "<p>Tienes el icono de <b>ALMMA</b> en el escritorio. Entra siempre desde él: se abre en su propia ventana, sin la barra del navegador.</p><p>Si no lo ves en el escritorio, búscalo en el menú Inicio de Windows.</p>");
  });
  // algunos navegadores tardan en ofrecerla o no lo hacen nunca: sale igual, con la explicación
  listo(() => setTimeout(() => { if (!lee(SI)) ensena(); }, 2500));
})();
