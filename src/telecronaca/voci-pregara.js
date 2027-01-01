// I file della scaletta passano dal medesimo canale e dal medesimo cache della
// diretta. Si scaldano nell’ordine della regia, senza aspettare tutto il pacchetto.
export function creaVociPregara({ piano, audio, onCue, onEpisodio, onSaluto, onAlternativa, frequenza, clock = () => performance.now() }) {
  const chiusura = new AbortController(), usati = new Set(), ritenti = new Map();
  const preparati = new Map(), ritentati = new Set();
  let istante = null, attiva = null, chiusa = false, terminata = -Infinity;
  let sospesa = false, ultimoStacco = Infinity;
  function pronta(cue) { return audio.canPlay(cue.parti[0]) === true; }
  async function preparaClip(clip) {
    try { preparati.set(clip.id, await audio.preparaClip(clip,{signal:chiusura.signal,pregara:true}) !== false); }
    catch { preparati.set(clip.id,false); }
  }
  function recupera(clip) {
    const stato = audio.canPlay(clip), id = clip.id;
    // Un saluto con un download lento non occupa il ritento del servizio.
    // Anche un file espulso da IndexedDB dopo il precarico può essere riletto.
    if (!ritentati.has(id) && ((stato === 'not-ready' || stato === 'http-error') && preparati.get(id) === false
      || stato === 'local-read-failed' && preparati.has(id))) {
      ritentati.add(id);
      void preparaClip(clip);
    } else if (stato === 'clip-not-ready' && clock() >= (ritenti.get(id) || 0)) {
      ritenti.set(id,clock()+500);
      void audio.warm({...clip,priority:110});
    }
  }
  function parte(cue) {
    const presa = cue.parti[0];
    const ultima = piano.cues.every(c => usati.has(c.id) || c.entro-istante.secondi < c.durata + .1);
    // Il buffer decodificato dà il momento dello stacco sulla prima contesa.
    // La fine del parlato arriva comunque dal callback del mixer.
    ultimoStacco = ultima ? clock() + (audio.durationMs?.(presa) ?? cue.durata*1000) - 1000 : Infinity;
    audio.play(presa,{
      onEnd({ reason }) {
        if (chiusa || attiva !== cue) return;
        attiva = null;
        terminata = clock();
        if (reason !== 'ended' || sospesa) return;
        if (cue.saluto) onSaluto?.(cue.fatto.squadre,presa.id);
        if (cue.episodio) onEpisodio?.(cue.episodio,true);
        else if (piano.alternativaDopo) onAlternativa?.(piano.squadre,piano.alternativaDopo,presa.id);
      },
      onError() { if (attiva === cue) attiva = null; }
    });
    if (attiva === cue) onCue?.(cue);
  }
  function aggiorna(momento) {
    if (chiusa || !Number.isFinite(momento?.secondi)) return 'finita';
    sospesa = false; istante = momento;
    if (attiva) return clock() >= ultimoStacco ? 'raccordo' : 'in-onda';
    const { secondi } = istante;
    // Le voci seguono il tempo della partita. Lo stacco di camera può cadere
    // dentro una battuta o fra le due voci dello stesso scambio.
    const rimaste = piano.cues.filter(c => !usati.has(c.id) && c.entro - secondi >= c.durata + .1);
    if (!rimaste.length) return 'finita';
    if (clock() - terminata < 240) return 'attesa';
    const candidate = rimaste.filter(c => c.da <= secondi);

    const apertura = candidate.find(c => c.apertura);
    const cue = apertura ? (pronta(apertura) ? apertura : null) : candidate.find(c => pronta(c) && !rimaste.some(prossima => prossima.da > secondi
      && prossima.priorita > c.priorita && pronta(prossima)
      && secondi + c.durata + .24 > prossima.entro - prossima.durata - .1));
    if (!cue) {
      for (const c of candidate) recupera(c.parti[0]);
      return 'attesa';
    }
    usati.add(cue.id); attiva = cue; parte(cue);
    return attiva ? 'in-onda' : 'attesa';
  }
  function pausa() {
    sospesa = true;
    if (attiva) { attiva = null; audio.stop('pregara-pausa'); }
  }
  function chiudi() { if (!chiusa) { chiusa = true; chiusura.abort(); pausa(); } }
  const inFrequenza = piano.cues.filter(c => c.parti.length === 1 && !c.episodio?.storia.soloInDialogo
    && (!c.facoltativo || frequenza !== 'discreta') && (!c.soloVivace || frequenza === 'vivace'));
  piano = { ...piano, cues: inFrequenza.slice().sort((a,b) => b.priorita - a.priorita || a.entro - b.entro) };
  // Al massimo due incisioni, accolte in parallelo dalla coda del mixer.
  const pronto = Promise.all(piano.cues.map(c => preparaClip(c.parti[0])));
  return { aggiorna, pausa, chiudi, pronto, getDebug: () => ({ scena: istante?.fase, attiva: attiva?.id, ascoltate: [...usati] }) };
}
