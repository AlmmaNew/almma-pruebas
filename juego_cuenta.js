/* Recuento de partidas de los juegos (31-12-2026, petición de Arturo): cuántas se empiezan y se terminan, por grupo (oficina, montadores, tiendas) y semana.
   SIN nombres: la base de datos solo suma 1 (contar_juego → juegos_recuento), no guarda quién, ni la tienda, ni el día. La ayuda lo dice así: si cambia, cambiarla.
   «Empezada» = primer movimiento, no abrir la ventana. Sin cobertura se queda apuntado en el aparato y se suma otro día. Se ve en Panel de dirección. */
(function () {
  const GUARDA = "almma_juego_cuenta", JUEGOS = ["camion", "oficina", "semana"];
  const leer = () => { try { const l = JSON.parse(localStorage.getItem(GUARDA)); return Array.isArray(l) ? l.filter(x => Array.isArray(x) && JUEGOS.includes(x[0])) : []; } catch (e) { return []; } };
  const guardar = l => { try { localStorage.setItem(GUARDA, JSON.stringify(l.slice(-50))); } catch (e) {} };
  let enviando = false;
  async function enviar() {
    if (enviando || window.ALMMA_VISTA || typeof client === "undefined" || navigator.onLine === false) return;
    enviando = true;
    try {
      for (let l = leer(); l.length; l = leer()) {
        const { error } = await client.rpc("contar_juego", { p_juego: l[0][0], p_fin: !!l[0][1] });
        if (error) break;   // se queda para la próxima
        guardar(leer().slice(1));
      }
    } catch (e) {}
    enviando = false;
  }
  // la llaman juego.js, juego_oficina.js y juego_semana.js. En «Ver como una tienda» no cuenta
  window.contarJuego = function (juego, fin) { if (window.ALMMA_VISTA) return; guardar([...leer(), [juego, fin ? 1 : 0]]); enviar(); };
  addEventListener("online", enviar);
  addEventListener("load", () => { if (leer().length) setTimeout(enviar, 3000); });
})();
