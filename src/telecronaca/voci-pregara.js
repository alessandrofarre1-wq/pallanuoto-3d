// I file della scaletta passano dal medesimo canale e dal medesimo cache della
// diretta. Si scaldano nell’ordine della regia, senza aspettare tutto il pacchetto.
export function creaVociPregara({ piano, audio, onCue, onEpisodio, frequenza, clock = () => performance.now() }) {
  const chiusura = new AbortController(), usati = new Set(), caricati = new Set(), ritenti = new Map();
  let istante = null, attiva = null, chiusa = false, terminata = -Infinity, timer = null;
  let sospesa = false;
  function pronta(cue) { return cue.parti.every(p => audio.canPlay(p) === true); }
  async function prepara() {
    for (const cue of piano.cues) {
      for (const clip of cue.parti) {
        if (chiusa) return;
        if (caricati.has(clip.id)) continue;
        caricati.add(clip.id);
        try { await audio.preparaClip(clip, { signal: chiusura.signal }); }
        catch { /* Una registrazione assente non deve bloccare la scena seguente. */ }
      }
    }
  }
  function parte(cue, i) {
    if (chiusa || sospesa || attiva !== cue) return;
    if (audio.canPlay(cue.parti[i]) !== true) { attiva = null; return; }
    audio.play(cue.parti[i], {
      onEnd({ reason }) {
        if (chiusa || attiva !== cue) return;
        if (reason === 'ended' && !sospesa && i + 1 < cue.parti.length) {
          const numero = cue.parti[i].phase === 'punteggio' && cue.parti[i + 1].phase === 'punteggio';
          timer = setTimeout(() => { timer = null; parte(cue, i + 1); }, numero ? 55 : 140);
        } else { attiva = null; terminata = clock(); }
      },
      onError() { if (attiva === cue) attiva = null; },
    });
    if (i === 0 && attiva === cue) {
      if (cue.episodio) onEpisodio?.(cue.episodio);
      onCue?.(cue);
    }
  }
  function aggiorna(momento) {
    if (chiusa || !Number.isFinite(momento?.secondi)) return;
    sospesa = false; istante = momento;
    if (attiva || clock() - terminata < 240) return;
    const { secondi } = istante;
    // Le voci seguono il tempo della partita. Lo stacco di camera può cadere
    // dentro una battuta o fra le due voci dello stesso scambio.
    const candidate = piano.cues.filter(c => !usati.has(c.id) && (!c.dopo || usati.has(c.dopo))
      && c.da <= secondi && c.entro - secondi >= c.durata + .1);
    const apertura = candidate.find(c => c.apertura);
    const cue = apertura ? (pronta(apertura) ? apertura : null) : candidate.find(pronta);
    if (!cue) {
      // Una registrazione di fine presentazione può essere stata espulsa
      // mentre si scaldavano le voci della partita. Recupero solo in finestra.
      for (const p of (apertura || candidate[0])?.parti || []) {
        if (audio.canPlay(p) !== 'clip-not-ready' || clock() < (ritenti.get(p.id) || 0)) continue;
        ritenti.set(p.id, clock() + 500);
        void audio.warm({ ...p, priority: 110 });
      }
      return;
    }
    usati.add(cue.id); attiva = cue; parte(cue, 0);
  }
  function pausa() {
    sospesa = true; clearTimeout(timer); timer = null;
    if (attiva) { attiva = null; audio.stop('pregara-pausa'); }
  }
  function chiudi() { if (!chiusa) { chiusa = true; chiusura.abort(); pausa(); } }
  const inFrequenza = piano.cues.filter(c => (!c.facoltativo || frequenza !== 'discreta') && (!c.soloVivace || frequenza === 'vivace'));
  piano = { ...piano, cues: inFrequenza };
  const pronto = prepara();
  return { aggiorna, pausa, chiudi, pronto, getDebug: () => ({ scena: istante?.fase, attiva: attiva?.id, ascoltate: [...usati] }) };
}
