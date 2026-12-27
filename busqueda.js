/* Búsquedas que no distinguen tildes, mayúsculas, apóstrofos ni signos.
   - normBusq(texto): para filtrar listas ya cargadas en la pantalla.
   - regexBusq(texto): para buscar en la base de datos con imatch (expresión regular sin mayúsculas). Cada vocal vale con o
     sin tilde, la n vale por la ñ y al revés, y la c por la ç («muñoz» y «munoz» encuentran «MUÑOZ»; «garcia», «García»);
     los signos y espacios pasan a «cualquier cosa»: «o'brien» encuentra «OBrien». */
(function () {
  const sinTildes = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  window.normBusq = (s) => sinTildes(s).toLowerCase().replace(/[^a-z0-9ñ]+/g, " ").trim().replace(/ñ/g, "n");
  window.normBusqDato = (s) => sinTildes(s).toLowerCase().replace(/ñ/g, "n").replace(/[^a-z0-9]+/g, " ");
  const VAR = { a: "[aáàäâ]", e: "[eéèëê]", i: "[iíìïî]", o: "[oóòöô]", u: "[uúùüû]", n: "[nñ]", c: "[cç]" };
  window.regexBusq = (s) => {
    const toks = sinTildes(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    return toks.length ? toks.map(t => t.replace(/[aeiounc]/g, x => VAR[x])).join(".*") : ".";
  };
})();
