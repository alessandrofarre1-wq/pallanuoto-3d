import { convocatiNomi } from './nomi.js';
import { identitaDaReferto } from './identita-referto.js';

// La scheda è affiancata alla clip solo se testo, ID e voce coincidono. In
// memoria entrano i due paesi della gara e soltanto gli atleti convocati.
const codice = squadra => squadra?.codice || squadra?.code || squadra?.short;
const squadrePresenti = (scheda, codici) => scheda.squadre.every(c => codici.includes(c));
const dataISO = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const FATTO = 'history.card:';
export const EVENTO_STORICO = 'historical_note';
export function storieDellaGara({ schedeStoriche, teams, nazionali, club = [], leggende = [], al = new Date().toISOString().slice(0, 10) }) {
  const storiche = [];
  if (!schedeStoriche?.schede?.length || !dataISO(al)) return storiche;
  const codici = (teams || []).map(codice), naz = new Set(nazionali), societa = new Set(club);
  const stagioni = new Map(leggende.map(t => [t.codice, t.stagione]));
  const ambitoCodice = c => naz.has(c) ? 'nazionale' : societa.has(c) ? 'club' : stagioni.has(c) ? 'leggenda' : null;
  if (codici.length !== 2 || !codici.every(c => ambitoCodice(c))) return storiche;
  const ambito = ambitoCodice(codici[0]);
  if (ambito !== ambitoCodice(codici[1])) return storiche;
  const rosa = new Set(convocatiNomi(teams).map(p => p.identity));
  // L'episodio e la data da soli possono indicare un intero turno. Si unisce
  // la prestazione personale solo se il referto condiviso identifica una sola
  // coppia nell'archivio completo, prima di filtrare per la gara di oggi.
  const duelli = new Map();
  const chiave = (s, fonte) => [s.ambito || 'nazionale',s.competizione || '',s.episodio,s.data,fonte].join('|');
  for (const s of schedeStoriche.schede) {
    if (!s.episodio || !Array.isArray(s.fonti) || !Array.isArray(s.squadre) || s.squadre.length !== 2 || s.squadre[0] === s.squadre[1]) continue;
    const coppia = [...s.squadre].sort().join('|');
    for (const fonte of s.fonti) {
      const k = chiave(s,fonte);
      duelli.set(k,!duelli.has(k) || duelli.get(k) === coppia ? coppia : null);
    }
  }
  for (const scheda of schedeStoriche.schede) {
    const { id, squadre, giocatore, data, fonti, testo } = scheda;
    const pubblicazione = scheda.disponibileDal || scheda.pubblicato;
    if ((scheda.ambito || 'nazionale') !== ambito || !Array.isArray(squadre) || squadre.length < 1 || squadre.length > 2 || new Set(squadre).size !== squadre.length
        || !squadrePresenti(scheda, codici) || !dataISO(data) || data > al
        || (pubblicazione != null && (!dataISO(pubblicazione) || pubblicazione > al || data >= al))
        || !Array.isArray(fonti) || !fonti.length || !fonti.every(f => typeof f === 'string' && f.startsWith('https://'))
        || (giocatore && (typeof giocatore !== 'string' || !squadre.includes(giocatore.split(':')[0]) || !rosa.has(giocatore)))) continue;
    if (giocatore?.includes(':club-')) {
      const [squadra,id] = giocatore.split(':');
      const team = teams.find(t => codice(t) === squadra);
      if (!(team.rosa || team.roster || []).some(p => identitaDaReferto(p,{id,nome:scheda.nomeGiocatore}))) continue;
    }
    if (ambito === 'leggenda' && squadre.some(c => {
      const stagione = stagioni.get(c), inizio = Number(stagione?.slice(0, 4));
      return !inizio || (scheda.stagione && scheda.stagione !== stagione) || data > (inizio + 1) + '-06-30';
    })) continue;
    const riferimenti = new Set((scheda.episodio ? fonti : []).map(f => duelli.get(chiave(scheda,f)))
      .filter(coppia => coppia && coppia.split('|').includes(squadre[0])));
    const squadreIncontro = squadre.length === 2 ? squadre : riferimenti.size === 1 ? [...riferimenti][0].split('|') : null;
    storiche.push({ id, text: testo, speaker: 'analyst', event: EVENTO_STORICO, kind: EVENTO_STORICO, fonti,
      mode: 'guarded', family: 'storia:' + (scheda.episodio || id), semanticGroup: id, editorialValue: 5, editorialTier: 'preferred',
      relevance: squadre.length === 2 ? 3 : giocatore ? 2 : 1,
      matchEligible: !scheda.soloInDialogo, requiredFacts: [FATTO + id], storia: { squadre, squadreIncontro, giocatore: giocatore || null, data, ambito, competizione: scheda.competizione || null,
        ...(scheda.soloTabellino || scheda.riscontro?.campo || scheda.riscontroTiri
          || scheda.riscontroIndividuale && scheda.riscontroIndividuale.tipo !== 'rigore' ? {soloTabellino:true} : {}),
        ...(scheda.soloInDialogo ? {soloInDialogo:true} : {}),
        ...(pubblicazione ? { pubblicazione, genere: scheda.genere || 'cronaca' } : {}) },
      ...(giocatore ? { subject: { role: 'protagonista', id: giocatore } } : {}) });
  }
  return storiche;
}

// Il cartello usa la stessa scheda verificata anche senza canale audio. In
// voce entra soltanto se esiste una registrazione esatta del medesimo testo.
export function selezionaSchede(dati) {
  const storiche = [], clips = [];
  if (!dati.audioStorico?.clips?.length) return { storiche, clips };
  const perId = new Map(dati.audioStorico.clips.map(c => [c.phraseId, c]));
  for (const storia of storieDellaGara(dati)) {
    const clip = perId.get(storia.id);
    if (!clip || clip.id !== storia.id || clip.speaker !== storia.speaker || clip.event !== storia.event
        || clip.text !== storia.text || !clip.url || !(clip.duration > 0) || !(clip.bytes > 0)) continue;
    storiche.push(storia);
    clips.push(clip);
  }
  return { storiche, clips };
}

function pertinente(p, contesto) {
  const scheda = p.storia, teams = contesto?.teams;
  if (!scheda || scheda.soloInDialogo || teams?.length !== 2 || !squadrePresenti(scheda, teams.map(codice))) return false;
  const coppia = scheda.squadreIncontro || scheda.squadre;
  if (coppia.length === 2 && !teams.every(t => coppia.includes(codice(t)))) return false;
  if (!scheda.giocatore) return coppia.length === 2;
  // Il cognome riguarda il portatore effettivamente inquadrato, anche quando
  // un altro uomo eredita lo stesso numero o lo stesso corpo dopo un cambio.
  const porta = contesto.ball?.holder;
  return porta?.identity === scheda.giocatore && !porta.excluded
    && teams.some(t => t.players?.some(p => p.identity === scheda.giocatore && !p.excluded));
}

// Minimi fra due storie consecutive: tempo reale per non accodare le voci dopo
// una pausa e tempo giocato per non raccontare più episodi durante la stessa sosta.
const CADENZA = {
  discreta: { reale: 72000, giocato: 75, massimo: 4 },
  normale: { reale: 45000, giocato: 48, massimo: 8 },
  vivace: { reale: 29000, giocato: 32, massimo: 12 },
};
export function schedaStoricaAmmessa(phrase, context, history, now, frequenza = 'normale') {
  if (phrase.kind !== EVENTO_STORICO || !context.historyWindow || !pertinente(phrase, context)) return false;
  const dette = history.filter(h => h.eventType === EVENTO_STORICO), ritmo = CADENZA[frequenza] || CADENZA.normale;
  if (dette.length >= ritmo.massimo || dette.some(h => h.phraseId === phrase.id || h.family === phrase.family
    || ((phrase.storia.genere || h.storia?.genere) && h.storia?.data === phrase.storia.data))) return false;
  const ultima = dette.at(-1);
  if (!ultima) return true;
  return now - ultima.time >= ritmo.reale && (!Number.isFinite(ultima.playedSeconds)
    || context.playedSeconds - ultima.playedSeconds >= ritmo.giocato);
}

// Si ricordano soltanto gli episodi effettivamente ascoltati. È un elenco di
// poche stringhe, condiviso fra le partite; in modalità privata funziona in RAM.
export function memoriaEpisodi(storage) {
  const chiave = 'waterpolo7-telecronaca-episodi', limite = 32;
  let recenti = [];
  try {
    const letti = JSON.parse(storage?.getItem(chiave) || '[]');
    if (Array.isArray(letti)) recenti = letti.filter(f => typeof f === 'string' && f.startsWith('storia:')).slice(-limite);
  } catch { /* Memoria del dispositivo facoltativa. */ }
  const chiaveDialoghi = 'waterpolo7-telecronaca-ultimo-dialogo';
  let dialoghi = new Map();
  try {
    const salvati = JSON.parse(storage?.getItem(chiaveDialoghi) || '{}');
    dialoghi = new Map(Object.entries(salvati).filter(([,id]) => typeof id === 'string'));
  } catch { /* Il primo dialogo parte dall'apertura editoriale. */ }
  const chiaveSaluti = 'waterpolo7-telecronaca-ultimo-saluto';
  let saluti = new Map();
  try {
    const letti = JSON.parse(storage?.getItem(chiaveSaluti) || '{}');
    saluti = new Map(Object.entries(letti).filter(([,id]) => typeof id === 'string'));
  } catch { /* Il primo saluto presenta le squadre. */ }
  const coppia = codici => [...codici].sort().join('|');
  function salutoAscoltato(codici,id) {
    saluti.set(coppia(codici),id);
    try { storage?.setItem(chiaveSaluti,JSON.stringify(Object.fromEntries(saluti))); } catch { /* Solo in RAM. */ }
  }
  function ricordaTurno(codici,id) {
    dialoghi.set(coppia(codici),id);
    try { storage?.setItem(chiaveDialoghi,JSON.stringify(Object.fromEntries(dialoghi))); } catch { /* Solo in RAM. */ }
  }
  function alternativaAscoltata(codici,precedente,id) {
    if (dialoghi.get(coppia(codici)) === precedente) ricordaTurno(codici,id);
  }
  function ascoltata(p, dialogo) {
    if (p?.kind !== EVENTO_STORICO) return;
    if (dialogo === true) {
      const squadre = p.storia.squadreIncontro || p.storia.squadre;
      if (squadre?.length === 2) ricordaTurno(squadre,p.id);
    }
    const indice = recenti.indexOf(p.family);
    if (indice >= 0) recenti.splice(indice, 1);
    recenti.push(p.family);
    if (recenti.length > limite) recenti.shift();
    try { storage?.setItem(chiave, JSON.stringify(recenti)); } catch { /* Conservato in RAM. */ }
  }
  return { recenti, ascoltata, alternativaAscoltata, ultimoDialogo: codici => dialoghi.get(coppia(codici)),
    salutoAscoltato, ultimoSaluto: codici => saluti.get(coppia(codici)) };
}

// A parità di voci disponibili, la prima parentesi apre sul confronto diretto.
// Poi alterniamo il paese e l’angolazione, dando spazio all’atleta visibile.
export function preferenzaStorica(phrase, context, history, recentEpisodes = []) {
  const nota = phrase.storia;
  if (!nota || !pertinente(phrase, context)) return -10;
  const indice = recentEpisodes.lastIndexOf(phrase.family);
  const recenza = indice < 0 ? 0 : 4 + 2 * (indice + 1) / recentEpisodes.length;
  const competizione = context.competition && nota.competizione === context.competition ? 4 : 0;
  const editoriale = nota.genere && indice < 0 ? 5 : 0;
  if (!history.length) return phrase.relevance + competizione + editoriale - recenza;
  const diretta = nota.squadre.length > 1, personale = !!nota.giocatore;
  let peso = personale ? 5 : diretta ? 2 : 3;
  const recenti = history.slice(-2).map(h => h.storia).filter(Boolean);
  for (const [i, precedente] of recenti.reverse().entries()) {
    if (diretta && precedente.squadre.length > 1) peso -= i ? 1 : 3;
    if (!diretta && precedente.squadre.length === 1 && precedente.squadre[0] === nota.squadre[0]) peso -= i ? 1 : 3;
    if (personale && precedente.giocatore === nota.giocatore) peso -= 3;
  }
  return peso + competizione + editoriale - recenza;
}

export function finestraStoricaValida(event, context) {
  return !!context.historyWindow && event.context?.historyWindow === context.historyWindow
    && event.context?.matchId === context.matchId && event.context?.period === context.period
    && event.context?.score?.every((n, i) => n === context.score?.[i])
    && (context.historyWindow === 'quiet' && context.phase === 'live' && context.state === 'play' && event.context.possession === context.possession
      || context.historyWindow === 'restart' && context.phase === 'pause' && context.state === 'stop');
}

// Proposta a priorità minima. La regia conta soltanto i contributi effettivamente
// andati in voce: un tiro o una cache ancora fredda lasciano una nuova occasione.
export function creaProposteStoriche(storiche, introdotta = () => false, prepara) {
  let partita, prossimo = 0, progressivo = 0, finestra = null;
  return (context, now) => {
    if (!storiche.length || !context?.matchId || !Number.isFinite(now)) return null;
    if (context.matchId !== partita) { partita = context.matchId; prossimo = 0; progressivo = 0; finestra = null; }
    if (!context.historyWindow || context.playedSeconds < 6) { finestra = null; return null; }
    // Al fischio c’è una nuova occasione anche se un passaggio ha fatto decadere
    // il tentativo precedente. In quiete continua il ritento segue la pausa vocale.
    if (finestra !== context.historyWindow) { finestra = context.historyWindow; prossimo = 0; }
    if (now < prossimo) return null;
    const valide = storiche.filter(p => !introdotta(p) && pertinente(p, context));
    if (!valide.length) return null;
    prepara?.(valide, context);
    prossimo = now + 2400;
    const id = `${partita}:storia:${++progressivo}`;
    return { type: EVENTO_STORICO, id, chainId: id, context, priority: 1, ttl: 3200, time: now,
      facts: valide.map(p => FATTO + p.id), subjectIds: { protagonista: context.ball?.holder?.identity ?? null } };
  };
}
