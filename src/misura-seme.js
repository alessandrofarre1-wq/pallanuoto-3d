// v2.93, misura degli fps: con ?misura (e con ?prova, v2.98) il caso della partita è quello delle prove (seme 21), fissato prima che il gioco venga caricato (costanti.js lo legge
// una volta sola), e il film d'apertura si chiude da solo. Senza ?misura questo file non fa niente.
if(/[?&](misura|prova)\b/.test(globalThis.location?.search||'')&&globalThis.window&&!window.__rnd){
  let seme=21; window.__rnd=()=>{ seme=(Math.imul(seme,1664525)+1013904223)>>>0; return (seme+.5)/4294967296; };
  const film=document.getElementById('aperturaFilm'); if(film?.open) film.close();
}
