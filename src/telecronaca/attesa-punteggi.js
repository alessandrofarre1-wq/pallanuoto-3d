// I risultati hanno una registrazione per ciascun contesto di gol. Tutte le
// prese restano indicizzate; si prepara il suono dei soli risultati raggiungibili.
export function creaAttesaPunteggi(manifest, frasi) {
  const chiave = new Map(frasi.filter(p => p.semanticGroup?.startsWith('gol:punteggio:'))
    .map(p => [p.id, p.requiredFacts.find(f => f.startsWith('score.afterForScorer.'))?.slice('score.afterForScorer.'.length)]));
  const gruppi = new Map();
  for (const clip of manifest.clips) {
    const risultato = chiave.get(clip.phraseId || clip.id);
    if (!risultato) continue;
    if (!gruppi.has(risultato)) gruppi.set(risultato, []);
    gruppi.get(risultato).push(clip);
  }
  let partita, stato, precedente, ultimoGol, rete, riprovaDa = 0, chiuso = false, coda = [];
  const inCorso = new Map();
  function azzera() {
    coda = []; stato = null; precedente = null; ultimoGol = null; rete = null; riprovaDa = 0;
    for (const controller of inCorso.values()) controller.abort();
  }
  function carica() {
    while (!chiuso && coda.length && inCorso.size < 2) {
      const indice = coda.findIndex(r => !inCorso.has(r.clip.id));
      if (indice < 0) break;
      const [{clip,audio,online}] = coda.splice(indice,1);
      const pronta = audio.canPlay(clip);
      if (pronta === true || pronta === 'clip-not-ready') continue;
      const controller = new AbortController();
      inCorso.set(clip.id,controller);
      // Il poll fotografa il punteggio. Il trasferimento lavora fuori dal
      // callback del gioco e lascia i 24 MiB PCM alla selezione effettiva.
      Promise.resolve().then(() => !controller.signal.aborted && audio.preparaClip(clip,
        {signal:controller.signal,soloLocale:!online,decodifica:false})).catch(() => false).then(pronta => {
        if (online && !pronta && !controller.signal.aborted) riprovaDa = Date.now()+15000;
      }).finally(() => {
        inCorso.delete(clip.id);
        carica();
      });
    }
  }
  function aggiorna(context,audio,online = globalThis.navigator?.onLine !== false) {
    if (chiuso || !context || !audio) return;
    if (context.matchId !== partita) { azzera(); partita = context.matchId; }
    const score = context.score;
    if (context.phase === 'menu' || context.phase === 'ended' || context.shootout || context.regulationScoreKnown === false ||
        !Array.isArray(score) || score.length !== 2 || !score.every(n => Number.isSafeInteger(n) && n >= 0)) {
      if (riprovaDa) { riprovaDa = 0; stato = null; }
      return;
    }
    const [a,b] = score, nuovo = a+'-'+b+'/'+online;
    if (nuovo === stato && (!riprovaDa || Date.now()<riprovaDa)) return;
    if (rete != null && rete !== online) for (const controller of inCorso.values()) controller.abort();
    stato = nuovo; rete = online; riprovaDa = 0;
    const chiavi = new Set();
    if (precedente && (a !== precedente[0] || b !== precedente[1])) {
      ultimoGol = a === precedente[0]+1 && b === precedente[1] ? a+'-'+b
        : b === precedente[1]+1 && a === precedente[0] ? b+'-'+a : null;
    }
    if (ultimoGol) chiavi.add(ultimoGol);
    chiavi.add((a+1)+'-'+b); chiavi.add((b+1)+'-'+a);
    precedente = [a,b];
    const gruppiAttesi = [...chiavi].map(k => gruppi.get(k) || []);
    const prossimi = [];
    // A parità di rete disponibile entrambe le squadre devono avere la loro
    // prima lettura pronta prima di scaricare tutte le varianti per una sola.
    for (let i=0;gruppiAttesi.some(g => g[i]);i++) for (const g of gruppiAttesi) {
      const clip = g[i];
      if (!clip) continue;
      const pronta = audio.canPlay(clip);
      if (pronta !== true && pronta !== 'clip-not-ready') prossimi.push({clip,audio,online});
    }
    coda = prossimi;
    carica();
  }
  return {ids:new Set(chiave.keys()), aggiorna, inAttesa:() => coda.length+inCorso.size+(riprovaDa ? 1 : 0),
    dispose() { chiuso = true; azzera(); }};
}
