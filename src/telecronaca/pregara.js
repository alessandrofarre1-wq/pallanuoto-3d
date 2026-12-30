import { FASI_PREGARA, DURATA_PREGARA, momentoPregara } from '../pregara-tempi.js';
import { dossierPregara } from './dossier-pregara.js';
import { identitaDaReferto, precedentiDocumentati } from './precedenti-documentati.js';
import { profiloGiocatore } from './profili-giocatori.js';
import { EVENTO_STORICO } from './storico.js';
import { marcatoriPregara } from './dati/marcatori-pregara.js';

const inizio = {};
let trascorso = 0;
for (const { fase, durata } of FASI_PREGARA) {
  inizio[fase] = trascorso;
  trascorso += durata;
}

// La scaletta legge il referto salvato e le rose che entreranno davvero in acqua.
// Non avanza il calendario, non interroga il mercato e non usa il caso della partita.
const codice = squadra => squadra?.codice || squadra?.short;
const dataISO = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const gol = n => Number.isSafeInteger(n) && n >= 0;
const nomiGare = { a1: 'Serie A1', champions: 'Champions League', mondiali: 'Mondiali', europei: 'Europei', olimpiadi: 'Olimpiadi' };
const fontiWeb = a => Array.isArray(a) && a.length > 0 && a.every(s => typeof s === 'string' && /^https:\/\/[^/\s]+\//.test(s));
const giocatori = t => Array.isArray(t?.rosa) ? t.rosa.filter(p => p?.id && p.nome && !p.senzaNome) : [];

// Anche una cronaca firmata può avere il tabellino fra le fonti supplementari.
// Per l'alternativa cerchiamo almeno un articolo di una delle redazioni seguite.
const redazioni = new Set(['total-waterpolo.com','waterpolo360news.com','swimswam.com','waterpoloplanet.com',
  'waterpolopeople.com','wpdworld.com','nuoto.com','oasport.it']);
function articoloPregara(fonte) {
  try {
    const url = new URL(fonte), dominio = url.hostname.replace(/^www\./,'');
    if (redazioni.has(dominio)) return true;
    if (dominio === 'worldaquatics.com' || dominio === 'federnuoto.it') return /\/(?:news|news-pallanuoto|notizie)\//.test(url.pathname);
    return (dominio === 'europeanaquatics.org' || dominio === 'championsleague.europeanaquatics.org')
      && /^\/[a-z][a-z0-9-]+-[a-z0-9-]+\/$/.test(url.pathname);
  } catch { return false; }
}

function altraCronaca(scheda, precedente) {
  const {storia} = scheda;
  if (storia.data === precedente.storia.data || scheda.family === precedente.family) return false;
  if (storia.genere === 'intervista' || storia.genere === 'tattica') return true;
  return storia.genere === 'cronaca' && (storia.giocatore || scheda.fonti.some(articoloPregara));
}

export function dataPregara(dati) {
  const adesso = dataISO(dati.al) ? dati.al : new Date().toISOString().slice(0, 10);
  const c = dati.carriera, tipo = dati.competizione || dati.partita?.tipo;
  const oggi = c?.competizioni?.[tipo]?.partite?.find(p => p.id === dati.partita?.id);
  if (!oggi || !Number.isInteger(c.anno) || !dati.settimana) return adesso;
  const numero = dati.settimana(tipo, oggi);
  if (!Number.isFinite(numero)) return adesso;
  const data = new Date(Date.UTC(c.anno, 8, 1 + Math.max(0, Math.floor((numero - 1) * 7)))).toISOString().slice(0, 10);
  return data < adesso ? data : adesso;
}

export function dataArchivioGara(dati) {
  const al = dataPregara(dati), c = dati.carriera;
  const inizio = Number.isInteger(c?.anno) && Number.isInteger(c.stagione) && c.stagione > 0
    ? (c.anno - c.stagione + 1) + '-09-01' : al;
  return inizio < al ? inizio : al;
}

function risultatiPregara({ torneo, carriera, partita, competizione, settimana }, codici, nome) {
  const competizioni = carriera?.competizioni || (torneo?.tipo ? { [torneo.tipo]: torneo } : {});
  const calendario = competizioni[competizione]?.partite;
  const oggi = calendario?.find(p => p.id === partita?.id);
  if (!oggi || !codici.includes(oggi.casa) || !codici.includes(oggi.ospite)) return [];
  const ciclo = carriera ? 'carriera' : 'torneo';
  const storico = [];
  function diretto(p) {
    return p && p.casa !== p.ospite && codici.includes(p.casa) && codici.includes(p.ospite)
      && gol(p.golCasa) && gol(p.golOspite);
  }
  function referto(p, tipo, stagione) {
    const rigori = p.rigoriCasa != null || p.rigoriOspite != null;
    if (rigori && (p.golCasa !== p.golOspite || !gol(p.rigoriCasa) || !gol(p.rigoriOspite) || p.rigoriCasa === p.rigoriOspite)) return null;
    const testo = (nomiGare[tipo] || tipo) + ' · ' + nome(p.casa) + ' ' + p.golCasa + '–' + p.golOspite + ' ' + nome(p.ospite)
      + (rigori ? ' (' + p.rigoriCasa + '–' + p.rigoriOspite + ' d.c.r.)' : '');
    return { tipo: 'risultato', id: p.id, competizione: tipo, fonte: ciclo, testo, casa: p.casa, ospite: p.ospite,
      golCasa: p.golCasa, golOspite: p.golOspite, rigoriCasa: p.rigoriCasa ?? null, rigoriOspite: p.rigoriOspite ?? null,
      diretto: true, rigori, stagione };
  }
  const stagioneDi = anno => Number.isInteger(anno) ? anno + '-' + String(anno + 1).slice(-2) : undefined;
  for (const [tipo, t] of Object.entries(competizioni)) {
    if (!Array.isArray(t?.partite)) continue;
    const stessa = tipo === competizione;
    if (!stessa && typeof settimana !== 'function') continue;
    const ora = settimana?.(competizione, oggi);
    const indiceOggi = calendario.indexOf(oggi);
    for (const [i, p] of t.partite.entries()) {
      if (p === oggi || !diretto(p)) continue;
      const quando = settimana?.(tipo, p);
      // Le gare del calendario dello stesso girone/turno hanno lo stesso orario
      // convenzionale. Un punteggio futuro simulato in un altro torneo non è cronaca.
      if (Number.isFinite(ora) && Number.isFinite(quando) ? quando > ora || quando === ora && (!stessa || i >= indiceOggi)
        : !stessa || i >= indiceOggi) continue;
      const fatto = referto(p, tipo, stagioneDi(carriera?.anno));
      if (fatto) storico.push({ ...fatto, indice: i, quando: quando ?? i });
    }
  }
  storico.sort((a, b) => b.quando - a.quando || b.indice - a.indice);
  for (const s of [...(carriera?.storico || [])].reverse()) {
    if (!Array.isArray(s.incontri) || !Number.isInteger(s.anno) || s.anno >= carriera.anno) continue;
    for (const p of [...s.incontri].reverse()) {
      if (!diretto(p)) continue;
      const fatto = referto(p, p.tipo, stagioneDi(s.anno));
      if (fatto) storico.push(fatto);
    }
  }
  return storico;
}

// Il cartello confronta due convocati nello stesso campione di scontri diretti.
// I gol sono quelli attestati dai referti disponibili della medesima edizione.
function marcatoriDiretti(teams, gara, al) {
  if (!gara) return;
  const righe = [], fonti = new Set();
  for (const [i,t] of teams.entries()) {
    const squadra = codice(t), avversaria = codice(teams[1-i]);
    let migliore;
    for (const giocatore of giocatori(t)) {
      const profili = profiloGiocatore({ squadra, giocatore, avversaria, al, stagione:gara.stagione, competizione:gara.competizione });
      const reti = profili[0]?.contributi.find(c => c.campo === 'gol');
      if (reti && reti.totale > (migliore?.gol || 0)) migliore = { giocatore, gol:reti.totale, referti:reti.referti };
    }
    if (!migliore) return;
    righe.push({ codice:squadra, nome:migliore.giocatore.nomeIntero || migliore.giocatore.nome, gol:migliore.gol });
    for (const r of migliore.referti) for (const fonte of r.fonti) fonti.add(fonte);
  }
  return { righe, fonte:[...fonti], diretto:true, torneo:[nomiGare[gara.competizione],gara.stagione].filter(Boolean).join(' ') };
}

export function creaScalettaPregara(dati = {}, archivio = {}) {
  const { variante = 0 } = dati;
  const teams = Array.isArray(dati.teams) ? dati.teams : [];
  const codici = teams.map(codice), nome = c => teams.find(t => codice(t) === c)?.name || dati.nomeSquadra?.(c) || c;
  const fatti = [], cues = [];
  if (codici.length !== 2 || !codici.every(Boolean) || codici[0] === codici[1]) return { fatti, cues, cartelli: [] };
  const indica = (tipo, f) => { const fatto = { tipo, ...f }; fatti.push(fatto); return fatto; };
  const partita = dati.partita, competizione = dati.competizione || partita?.tipo || dati.torneo?.tipo;
  const risultati = risultatiPregara({ ...dati, partita, competizione }, codici, nome);
  // Dal primo settembre della carriera sono i calendari del salvataggio a
  // stabilire chi ha vinto. Le gare reali rimangono il passato comune.
  const alArchivio = dataArchivioGara(dati);
  const documentati = precedentiDocumentati(codici,alArchivio).map(r => ({
    ...r, tipo:'risultato', diretto:true, rigori:gol(r.rigoriCasa) && gol(r.rigoriOspite),
    fonte:r.fonti, testo:[nomiGare[r.competizione] || r.competizione,r.stagione,
      nome(r.casa) + ' ' + r.golCasa + '–' + r.golOspite + ' ' + nome(r.ospite)].filter(Boolean).join(' · ')
  }));
  // Un campionato salvato ha una cronologia propria. Le statistiche della
  // stagione in gioco e quelle dei referti pubblicati mantengono le loro fonti.
  const serie = risultati.length ? risultati : documentati;
  const recenti = serie.filter(r => r.competizione === competizione).slice(0,5);
  let forma;
  if (recenti.length) {
    const righe = codici.map(c => {
      let fatti=0,subiti=0;
      for(const r of recenti) {
        fatti += r.casa === c ? r.golCasa : r.golOspite;
        subiti += r.casa === c ? r.golOspite : r.golCasa;
      }
      return {codice:c,fatti:fatti/recenti.length,subiti:subiti/recenti.length};
    });
    forma = indica('forma',{competizione,nomeCompetizione:nomiGare[competizione] || competizione,
      fonte:recenti[0].fonte,gare:recenti.length,righe,diretto:true});
  }
  fatti.push(...risultati,...documentati);
  const garaMarcatori = documentati.find(r => (!competizione || competizione === r.competizione) && r.marcatori?.length);
  const refertoMarcatori = marcatoriDiretti(teams, garaMarcatori, alArchivio) || marcatoriPregara(teams, alArchivio);
  const marcatori = refertoMarcatori && indica('marcatori', refertoMarcatori);
  const gioc = teams.map(t => {
    const convocati = giocatori(t);
    const titolari = t.players?.map(p => convocati.find(g => g.id === p?.scheda?.id)).filter(Boolean);
    const g = [...(titolari?.length ? titolari : convocati)].filter(g => Number.isFinite(g.ovr)).sort((a, b) => b.ovr - a.ovr)[0];
    return g && indica('giocatore', { squadra: codice(t), identity: codice(t) + ':' + g.id, nome: g.nomeIntero || g.nome,
      testo: nome(codice(t)) + ' · ' + (g.nomeIntero || g.nome), fonte: titolari?.length ? 'formazione' : 'rosa', titolare: !!titolari?.length, valutazione: g.ovr });
  });
  let classifica;
  if (Array.isArray(dati.classifica) && dati.classifica.length === 2 && dati.classifica.every((r, i) => r?.codice === codici[i]
      && Number.isSafeInteger(r.posizione) && r.posizione > 0 && Number.isSafeInteger(r.punti)
      && Number.isSafeInteger(r.giocate) && r.giocate > 0)) {
    const righe = dati.classifica.map(({ codice, posizione, punti, giocate }) => ({ codice, posizione, punti, giocate }));
    classifica = indica('classifica', { righe, fonte: 'classifica-prima-della-gara',
      testo: righe.map(r => nome(r.codice) + ' · ' + r.posizione + 'ª · ' + r.punti + ' punti').join(' / ') });
  }
  const clip = (archivio.clips || []).filter(c => c?.url && c.duration > 0 && c.text && c.id);
  const varianteDi = list => list.length ? list[Math.abs(Math.trunc(variante)) % list.length] : null;
  const prendi = (phase, variant, campi = {}) => varianteDi(clip.filter(c => c.phase === phase && (variant == null || c.variant === variant)
    && Object.entries(campi).every(([k, v]) => c[k] === v)));
  const registra = (id, da, entro, presa, fatto, extra = {}) => {
    if (!presa || !fatto || presa.duration > entro - da - .12) return;
    cues.push({ id, scena:momentoPregara(da).fase, da, entro, parti:[presa], durata:presa.duration, priorita:65,
      speaker:presa.speaker, testo:presa.text, fatto, ...extra });
  };
  const identita = new Set(teams.flatMap(t => giocatori(t).map(g => codice(t) + ':' + g.id)));
  const fontiStorie = dati.storieLocali?.(alArchivio) ?? archivio.storiche ?? [];
  const audioStorie = new Map((archivio.storiche || []).filter(s => s.clip?.text === s.text).map(s => [s.id, s.clip]));
  // Le schede concepite per l'azione a volte indicano il portatore con
  // «questa squadra». In studio il soggetto deve capirsi a occhi chiusi.
  const daStudio = s => s?.text && !/con la calotta di questa squadra|\b(?:da|a|di) (?:il|lo|i|gli) |\b(Singapore) \1\b/iu.test(s.text);
  const schede = fontiStorie.filter(s => dataISO(s?.storia?.data) && s.storia.data < alArchivio && fontiWeb(s.fonti)
    && (!s.storia.pubblicazione || s.storia.pubblicazione <= alArchivio)
    && s.storia.squadre?.length && s.storia.squadre.every(c => codici.includes(c))
    && (!s.storia.giocatore || identita.has(s.storia.giocatore)));
  const schedePerId = new Map(schede.map(s => [s.id,s]));
  const fineApertura = 10, fineRacconto = DURATA_PREGARA - .6;
  const maxDurata = fineRacconto - fineApertura - .5;
  // Una presa multivoce è un solo file. Anche se cambia l’inquadratura,
  // il passaggio fra chi racconta e chi commenta resta quello della registrazione.
  const servizi = clip.filter(c => {
    if (c.phase !== 'servizio' || c.squadre?.length !== 2 || !codici.every(k => c.squadre.includes(k))
        || c.duration > maxDurata || c.event !== 'pregame' || !dataISO(c.data) || c.data >= alArchivio || !dataISO(c.pubblicato) || c.pubblicato > alArchivio
        || !fontiWeb(c.fonti)) return false;
    if (c.origine) {
      const origine = schedePerId.get(c.origine)?.storia;
      const coppia = origine?.squadreIncontro || origine?.squadre;
      if (coppia?.length !== 2 || !codici.every(k => coppia.includes(k))) return false;
    }
    if (c.giocatore) {
      const [squadra,id] = c.giocatore.split(':');
      const team = teams.find(t => codice(t) === squadra);
      if (!giocatori(team).some(g => identitaDaReferto(g,{id,nome:c.nomeGiocatore}))) return false;
    }
    if (c.genere === 'duello' || c.duello) {
      if (c.duello?.length !== 2 || !teams.every(t => {
        const protagonista = c.duello.find(p => p.squadra === codice(t));
        return protagonista && giocatori(t).some(g => identitaDaReferto(g, protagonista));
      })) return false;
    }
    return true;
  });
  const editoriali = servizi.map(c => ({ id:c.id, text:c.text, kind:EVENTO_STORICO, clip:c, fonti:c.fonti,
    family:schedePerId.get(c.origine)?.family || 'storia:' + c.id,
    storia:{ squadre:c.squadre, data:c.data, pubblicazione:c.pubblicato, competizione:c.competizione, genere:c.genere,
      duello:c.duello, giocatore:c.giocatore } }));
  // Con un solo servizio la rivincita cambia argomento. Una seconda lettura
  // deve raccontare un altro incontro e reggersi da sola, anche senza domanda.
  const servizioAppenaAscoltato = editoriali.length === 1 && editoriali[0].id === dati.ultimoDialogo ? editoriali[0] : null;
  let candidati = editoriali;
  if (!editoriali.length || servizioAppenaAscoltato) {
    candidati = schede.filter(s => daStudio(s) && !s.storia.soloInDialogo && !s.storia.soloTabellino
      && audioStorie.has(s.id) && audioStorie.get(s.id).duration <= maxDurata
      && (!servizioAppenaAscoltato || altraCronaca(s,servizioAppenaAscoltato)));
  }
  const episodio = dossierPregara(candidati,{ codici, competizione, recenti:dati.episodiRecenti, ultimoDialogo:dati.ultimoDialogo });

  const incontro = indica('incontro', { fonte:'partita', squadre:codici, testo:codici.map(nome).join(' – ') });
  const coppia = [...codici].sort().join('|');
  const aperture = clip.filter(c => c.phase === 'incontroIntero' && c.variant === coppia && c.duration <= fineApertura - .12);
  const benvenuti = clip.filter(c => c.variant === 'benvenuto'
    || ['pregara_saluto_standard_02', 'pregara_saluto_standard_03'].includes(c.id));
  const altriSaluti = benvenuti.filter(c => c.id !== dati.ultimoSaluto);
  const ultimoConNomi = aperture.some(c => c.id === dati.ultimoSaluto);
  const apertura = (!ultimoConNomi && !servizioAppenaAscoltato || !benvenuti.length) && varianteDi(aperture)
    || varianteDi(altriSaluti.length ? altriSaluti : benvenuti);
  registra('saluto', 0, fineApertura, apertura, incontro, { apertura:true, saluto:true, priorita:100 });

  const incrocio = risultati[0] || documentati[0];
  const altri = documentati.filter(r => r !== incrocio);
  const stagioniPassate = altri.filter(r => r.stagione !== incrocio?.stagione);
  const risultato = risultati[1] || (stagioniPassate.length ? varianteDi(stagioniPassate) : varianteDi(altri));
  if (episodio) {
    const s = episodio, presa = s.clip?.phase === 'servizio' ? s.clip : audioStorie.get(s.id);
    const fatto = indica('archivio', { id:s.id, testo:s.text, fonte:s.fonti, data:s.storia.data,
      squadre:s.storia.squadreIncontro || s.storia.squadre, identity:s.storia.giocatore, duello:s.storia.duello });
    registra('storia1', 4.5, fineRacconto, presa, fatto,
      { episodio:s, priorita:94 });
  } else {
    // Se manca un servizio pertinente, prima si consulta la situazione del
    // salvataggio. I punteggi composti da numeri e cognomi restano nei cartelli.
    if (classifica) {
      const [a,b] = classifica.righe, scarto = Math.abs(a.punti - b.punti);
      const stato = !scarto ? 'pari' : scarto === 1 ? 'unPunto' : Math.min(a.posizione,b.posizione) === 1 ? 'primato' : null;
      if (stato) registra('classifica', 5, fineRacconto, prendi('classifica',stato), classifica);
    }
    if (!servizioAppenaAscoltato && !cues.some(c => !c.apertura) && !risultati.length) {
      for (const r of documentati) {
        const presa = prendi('cronacaPrecedente',r.id), inciso = presa?.referto;
        if (!inciso || !['data','casa','ospite','golCasa','golOspite','rigoriCasa','rigoriOspite']
          .every(k => (inciso[k] ?? null) === (r[k] ?? null))) continue;
        if (!(inciso.giocatori || []).every(p => {
          const tabella = p.campo === 'parate' ? r.portieri : r.marcatori;
          const atleta = giocatori(teams.find(t => codice(t) === p.squadra)).find(g => g.id === p.id);
          return tabella?.some(m => m.squadra === p.squadra && identitaDaReferto(atleta,m) && m[p.campo] === p.numero);
        })) continue;
        registra('incrocio', 5, fineRacconto, presa, r);
        break;
      }
    }
  }
  // Il cartello contiene solo colonne del referto. La frase incisa e la sua
  // durata appartengono alla voce e non entrano nella sovrimpressione.
  const campi = {
    forma: ['righe','gare','competizione','nomeCompetizione','diretto'], marcatori: ['righe','torneo','fonte','diretto'],
    risultato: ['casa','ospite','golCasa','golOspite','rigori','rigoriCasa','rigoriOspite','diretto','stagione','data','competizione'],
    giocatore: ['squadra','identity','nome'], classifica: ['righe'],
  };
  const cartelli = [], mostrati = new Set();
  function cartello(da, entro, opzioni) {
    const f = opzioni.find(v => v && !mostrati.has(v));
    if (!f) return;
    mostrati.add(f);
    const fatto = { tipo: f.tipo };
    for (const k of campi[f.tipo]) fatto[k] = f[k];
    if (fatto.competizione) fatto.competizione = nomiGare[f.competizione] || f.competizione;
    cartelli.push({ da, entro, fatto });
  }
  cartello(inizio.ingresso + .45, inizio.secco - .85, [incrocio, classifica, risultato, gioc[0]]);
  cartello(inizio.secco - .65, inizio.tuffo - .15, [forma, marcatori, risultato, classifica]);
  cartello(inizio.rientro + .25, inizio.cerchio + 3.2, [marcatori?.diretto && marcatori, risultato, classifica, marcatori, gioc[0]]);
  return { fatti, cues, cartelli, ...(servizioAppenaAscoltato && {alternativaDopo:servizioAppenaAscoltato.id, squadre:codici}) };
}
