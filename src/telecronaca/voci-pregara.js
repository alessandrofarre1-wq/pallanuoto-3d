import { rispostaAllaDomanda } from './regia.js';
import { pausaPartiPregara } from './pregara.js';

// I file della scaletta passano dal medesimo canale e dal medesimo cache della
// diretta. Si scaldano nell’ordine della regia, senza aspettare tutto il pacchetto.
export function creaVociPregara({ piano, audio, onCue, onEpisodio, frequenza, clock = () => performance.now() }) {
  const chiusura = new AbortController(), usati = new Set(), caricati = new Set(), ritenti = new Map();
  const daRecuperare = new Set();
  let recuperoInCorso = false;
  let istante = null, attiva = null, chiusa = false, terminata = -Infinity, timer = null;
  let sospesa = false, ultimaCompleta = null;
  function pronta(cue) { return cue.parti.every(p => audio.canPlay(p) === true); }
  async function preparaClip(clip) {
    if (chiusa || caricati.has(clip.id)) return;
    caricati.add(clip.id);
    try {
      if (await audio.preparaClip(clip, { signal: chiusura.signal, pregara:true }) === false) daRecuperare.add(clip.id);
    } catch { daRecuperare.add(clip.id); }
  }
  async function prepara() {
    const ordine = piano.cues.slice().sort((a,b) => a.da - b.da || b.priorita - a.priorita);
    const dialogo = ordine.find(c => rispostaAllaDomanda(c.parti[0]) === c.parti[1]?.id && c.parti.length === 2);
    // Mentre si preparano saluto e nomi, partono anche i due file del solo
    // dialogo scelto. Un cognome lento non occupa la finestra dell'intervista.
    const coppia = Promise.all((dialogo?.parti || []).map(preparaClip));
    for (const cue of ordine) {
      if (chiusa) break;
      for (const clip of cue.parti) await preparaClip(clip);
    }
    await coppia;
  }
  async function riprovaDownload(clip) {
    recuperoInCorso = true;
    try { await audio.preparaClip(clip, { signal: chiusura.signal, pregara:true }); }
    catch { /* Il prepartita prosegue con le voci disponibili. */ }
    finally { recuperoInCorso = false; }
  }
  function parte(cue, i) {
    if (chiusa || sospesa || attiva !== cue) return;
    const prima = cue.parti[i], dopo = cue.parti[i + 1];
    // Il referto si legge con un solo respiro. Il canale resta aperto fra i
    // due numeri anche durante il breve intervallo della congiunzione «a».
    const punteggio = audio.supportsCompositions && prima.phase === 'punteggio'
      && dopo?.phase === 'punteggio' && prima.speaker === dopo.speaker;
    const dialogo = audio.supportsCompositions && dopo && rispostaAllaDomanda(prima) === dopo.id;
    const composta = punteggio || dialogo;
    const lettura = composta ? { ...prima, parts: [prima, dopo] } : prima;
    const prossima = i + (composta ? 2 : 1);
    if (audio.canPlay(lettura) !== true) { attiva = null; return; }
    audio.play(lettura, {
      onPart(indice) { if (dialogo && indice === 1 && attiva === cue) onEpisodio?.(cue.episodio,true); },
      onEnd({ reason }) {
        if (chiusa || attiva !== cue) return;
        if (reason === 'ended' && !sospesa && prossima < cue.parti.length) {
          const pausa = pausaPartiPregara(cue.parti[prossima - 1], cue.parti[prossima]);
          timer = setTimeout(() => { timer = null; parte(cue, prossima); }, pausa * 1000);
        } else {
          if (reason === 'ended' && !sospesa) ultimaCompleta = cue.id;
          attiva = null;
          terminata = clock();
        }
      },
      onError() { if (attiva === cue) attiva = null; },
    });
    if (attiva === cue && prima.id === cue.episodio?.id) onEpisodio?.(cue.episodio);
    if (i === 0 && attiva === cue) onCue?.(cue);
  }
  function aggiorna(momento) {
    if (chiusa || !Number.isFinite(momento?.secondi)) return;
    sospesa = false; istante = momento;
    if (attiva || clock() - terminata < 240) return;
    const { secondi } = istante;
    // Le voci seguono il tempo della partita. Lo stacco di camera può cadere
    // dentro una battuta o fra le due voci dello stesso scambio.
    // Un racconto autonomo può andare in onda quando la domanda è in ritardo.
    // Una risposta scritta per quella precisa domanda richiede entrambe le voci.
    const rimaste = piano.cues.map(c => {
      if (c.episodio?.storia.soloInDialogo || !rispostaAllaDomanda(c.parti[0]) || usati.has(c.id)) return c;
      const [domanda, risposta] = c.parti;
      return audio.canPlay(risposta) === true && (audio.canPlay(domanda) !== true || c.entro - secondi < c.durata + .1)
        ? {...c, parti:[risposta], durata:risposta.duration} : c;
    }).filter(c => !usati.has(c.id) && (!c.dopo || c.dopo === ultimaCompleta)
      && c.entro - secondi >= c.durata + .1);
    const candidate = rimaste.filter(c => c.da <= secondi);

    const apertura = candidate.find(c => c.apertura);
    const cue = apertura ? (pronta(apertura) ? apertura : null) : candidate.find(c => pronta(c) && !rimaste.some(prossima => prossima.da > secondi
      && prossima.priorita > c.priorita && pronta(prossima)
      && secondi + c.durata + .24 > prossima.entro - prossima.durata - .1));
    if (!cue) {
      // Una registrazione di fine presentazione può essere stata espulsa
      // mentre si scaldavano le voci della partita. Recupero solo in finestra.
      for (const p of (apertura || candidate[0])?.parti || []) {
        const stato = audio.canPlay(p);
        if (stato === 'not-ready' && !recuperoInCorso && daRecuperare.delete(p.id)) {
          void riprovaDownload(p);
        }
        if (stato !== 'clip-not-ready' || clock() < (ritenti.get(p.id) || 0)) continue;
        ritenti.set(p.id, clock() + 500);
        void audio.warm({ ...p, priority: 110 });
      }
      return;
    }
    usati.add(cue.id); ultimaCompleta = null; attiva = cue; parte(cue, 0);
  }
  function pausa() {
    sospesa = true; clearTimeout(timer); timer = null;
    if (attiva) { attiva = null; audio.stop('pregara-pausa'); }
  }
  function chiudi() { if (!chiusa) { chiusa = true; chiusura.abort(); pausa(); } }
  const inFrequenza = piano.cues.filter(c => (!c.episodio?.storia.soloInDialogo
    || audio.supportsCompositions && c.parti.length === 2 && rispostaAllaDomanda(c.parti[0]) === c.episodio.id && c.parti[1].id === c.episodio.id)
    && (!c.facoltativo || frequenza !== 'discreta') && (!c.soloVivace || frequenza === 'vivace'));
  // A parità di precedenza serviamo prima la battuta che scade per prima.
  // Il precedente, il risultato e la classifica hanno finestre distinte.
  piano = { ...piano, cues: inFrequenza.slice().sort((a, b) => b.priorita - a.priorita || a.entro - b.entro) };
  const pronto = prepara();
  return { aggiorna, pausa, chiudi, pronto, getDebug: () => ({ scena: istante?.fase, attiva: attiva?.id, ascoltate: [...usati] }) };
}
