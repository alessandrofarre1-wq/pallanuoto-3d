import { FASI_PREGARA, DURATA_PREGARA } from '../pregara-tempi.js';
import { pausaFraIncisioni } from './regia.js';
import { notizieMercato } from './dati/mercato-pregara.js';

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

export function pausaPartiPregara(prima, dopo) {
  if (prima.phase === 'punteggio' && dopo.phase === 'punteggio') return pausaFraIncisioni(prima, dopo) / 1000;
  return prima.speaker === dopo.speaker ? .14 : .25;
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

function risultatiPregara({ torneo, carriera, partita, competizione, settimana }, codici, nome) {
  const competizioni = carriera?.competizioni || (torneo?.tipo ? { [torneo.tipo]: torneo } : {});
  const calendario = competizioni[competizione]?.partite;
  const oggi = calendario?.find(p => p.id === partita?.id);
  if (!oggi || !codici.includes(oggi.casa) || !codici.includes(oggi.ospite)) return [];
  const ciclo = carriera ? 'carriera' : 'torneo';
  const storico = [];
  for (const [tipo, t] of Object.entries(competizioni)) {
    if (!Array.isArray(t?.partite)) continue;
    const stessa = tipo === competizione;
    if (!stessa && typeof settimana !== 'function') continue;
    const ora = settimana?.(competizione, oggi);
    const indiceOggi = calendario.indexOf(oggi);
    for (const [i, p] of t.partite.entries()) {
      if (!p || p === oggi || !gol(p.golCasa) || !gol(p.golOspite) || p.casa === p.ospite
          || !codici.includes(p.casa) && !codici.includes(p.ospite)) continue;
      const quando = settimana?.(tipo, p);
      // Le gare del calendario dello stesso girone/turno hanno lo stesso orario
      // convenzionale. Un punteggio futuro simulato in un altro torneo non è cronaca.
      if (Number.isFinite(ora) && Number.isFinite(quando) ? quando > ora || quando === ora && (!stessa || i >= indiceOggi)
        : !stessa || i >= indiceOggi) continue;
      if ((p.rigoriCasa != null || p.rigoriOspite != null) && (p.golCasa !== p.golOspite
          || !gol(p.rigoriCasa) || !gol(p.rigoriOspite) || p.rigoriCasa === p.rigoriOspite)) continue;
      const rigori = p.rigoriCasa != null, diretto = codici.includes(p.casa) && codici.includes(p.ospite);
      const squadra = codici.includes(p.casa) && (!diretto || p.casa === codici[0]) ? p.casa : p.ospite;
      const inCasa = squadra === p.casa, fatti = inCasa ? p.golCasa : p.golOspite, subiti = inCasa ? p.golOspite : p.golCasa;
      const reti = rigori ? (inCasa ? [p.rigoriCasa, p.rigoriOspite] : [p.rigoriOspite, p.rigoriCasa]) : [fatti, subiti];
      const esito = reti[0] > reti[1] ? 'vittoria' : reti[0] < reti[1] ? 'sconfitta' : 'pareggio';
      const testo = (nomiGare[tipo] || tipo) + ' · ' + nome(p.casa) + ' ' + p.golCasa + '–' + p.golOspite + ' ' + nome(p.ospite)
        + (rigori ? ' (' + p.rigoriCasa + '–' + p.rigoriOspite + ' d.c.r.)' : '');
      storico.push({ tipo: 'risultato', id: p.id, competizione: tipo, fonte: ciclo, testo, squadra, casa: p.casa, ospite: p.ospite,
        golCasa: p.golCasa, golOspite: p.golOspite, rigoriCasa: p.rigoriCasa ?? null, rigoriOspite: p.rigoriOspite ?? null,
        diretto, esito, reti, rigori, indice: i, quando: quando ?? i });
    }
  }
  return storico.sort((a, b) => b.quando - a.quando || b.indice - a.indice);
}

// Il tabellone può ancora avere posti da assegnare. Una gara futura deve già
// avere due avversarie identificate, nello stesso calendario della sfida attuale.
function prossimaDocumentata(dati, competizione, codici, nome) {
  const competizioni = dati.carriera?.competizioni || (dati.torneo?.tipo ? { [dati.torneo.tipo]: dati.torneo } : {});
  const partite = competizioni[competizione]?.partite;
  const oggi = partite?.find(p => p.id === dati.partita?.id);
  if (!oggi || ![oggi.casa, oggi.ospite].every(c => codici.includes(c))) return;
  const ora = dati.settimana?.(competizione, oggi), indiceOggi = partite.indexOf(oggi);
  let prima;
  for (const [tipo, t] of Object.entries(competizioni)) {
    if (!Array.isArray(t?.partite) || tipo !== competizione && !Number.isFinite(ora)) continue;
    for (const [i, p] of t.partite.entries()) {
      if (p === oggi || p.golCasa != null || p.golOspite != null || !p.casa || !p.ospite || p.casa === p.ospite
          || !codici.includes(p.casa) && !codici.includes(p.ospite)) continue;
      const quando = dati.settimana?.(tipo, p) ?? i;
      if (Number.isFinite(ora) ? quando <= ora : i <= indiceOggi) continue;
      if (!prima || quando < prima.quando) prima = { tipo: 'calendario', quando, id: p.id, competizione: tipo,
        casa: p.casa, ospite: p.ospite, fonte: dati.carriera ? 'carriera' : 'torneo',
        testo: 'In calendario · ' + (nomiGare[tipo] || tipo) + ' · ' + nome(p.casa) + ' – ' + nome(p.ospite) };
    }
  }
  return prima;
}

export function creaScalettaPregara(dati = {}, archivio = {}) {
  const { carriera, valutazioni = [], variante = 0 } = dati;
  const teams = Array.isArray(dati.teams) ? dati.teams : [];
  const al = dataPregara(dati);
  const codici = teams.map(codice), nome = c => teams.find(t => codice(t) === c)?.name || dati.nomeSquadra?.(c) || c;
  const fatti = [], cues = [];
  if (codici.length !== 2 || !codici.every(Boolean) || codici[0] === codici[1]) return { fatti, cues, cartelli: [] };
  const indica = (tipo, f) => { const fatto = { tipo, ...f }; fatti.push(fatto); return fatto; };
  const partita = dati.partita, competizione = dati.competizione || partita?.tipo || dati.torneo?.tipo;
  const risultati = risultatiPregara({ ...dati, partita, competizione }, codici, nome);
  const recenti = risultati.filter((r, i, a) => a.findIndex(v => v.competizione === r.competizione && v.squadra === r.squadra && v.diretto === r.diretto) === i);
  const ultime = recenti.filter(r => risultati.find(p => p.competizione === r.competizione
    && (p.casa === r.squadra || p.ospite === r.squadra)) === r);
  fatti.push(...recenti);
  const prossima = prossimaDocumentata(dati, competizione, codici, nome);
  if (prossima) fatti.push(prossima);
  const gioc = teams.map(t => {
    const convocati = giocatori(t);
    const titolari = t.players?.map(p => convocati.find(g => g.id === p?.scheda?.id)).filter(Boolean);
    const g = [...(titolari?.length ? titolari : convocati)].filter(g => Number.isFinite(g.ovr)).sort((a, b) => b.ovr - a.ovr)[0];
    return g && indica('giocatore', { squadra: codice(t), identity: codice(t) + ':' + g.id, nome: g.nomeIntero || g.nome,
      testo: nome(codice(t)) + ' · ' + (g.nomeIntero || g.nome), fonte: titolari?.length ? 'formazione' : 'rosa', titolare: !!titolari?.length, valutazione: g.ovr });
  });
  let pronostico;
  if (valutazioni.length === 2 && valutazioni.every(x => Number.isFinite(x) && x > 0)) {
    const differenza = valutazioni[0] - valutazioni[1], favorita = Math.abs(differenza) <= 1 ? null : codici[differenza > 0 ? 0 : 1];
    pronostico = indica('pronostico', { favorita, valutazioni: [...valutazioni], fonte: 'valutazioni-formazione',
      testo: (favorita ? nome(favorita) + ' favorita' : 'Confronto equilibrato') + ' · Valori delle rose: ' + valutazioni.join(' e ') });
  }
  let classifica;
  if (Array.isArray(dati.classifica) && dati.classifica.length === 2 && dati.classifica.every((r, i) => r?.codice === codici[i]
      && Number.isSafeInteger(r.posizione) && r.posizione > 0 && Number.isSafeInteger(r.punti)
      && Number.isSafeInteger(r.giocate) && r.giocate > 0)) {
    const righe = dati.classifica.map(({ codice, posizione, punti, giocate }) => ({ codice, posizione, punti, giocate }));
    classifica = indica('classifica', { righe, fonte: 'classifica-prima-della-gara',
      testo: righe.map(r => nome(r.codice) + ' · ' + r.posizione + 'ª · ' + r.punti + ' punti').join(' / ') });
  }
  const prima = carriera?.storico?.filter(s => !s.soloNazionale && s.stagione === carriera.stagione - 1 && s.anno === carriera.anno - 1).at(-1);
  let movimento;
  if (prima?.club && carriera.club && prima.club !== carriera.club && codici.includes(carriera.club)) {
    const g = giocatori(teams.find(t => codice(t) === carriera.club)).find(p => p.carriera && p.id === carriera.atleta?.id);
    if (g) movimento = indica('trasferimento', { da: prima.club, a: carriera.club, identity: carriera.club + ':' + g.id, fonte: 'carriera',
      testo: (g.nomeIntero || g.nome) + ' · da ' + nome(prima.club) + ' a ' + nome(carriera.club) });
  }
  const clip = (archivio.clips || []).filter(c => c?.url && c.duration > 0 && c.text && c.id);
  const varianteDi = list => list.length ? list[Math.abs(Math.trunc(variante)) % list.length] : null;
  const prendi = (phase, variant, campi = {}) => varianteDi(clip.filter(c => c.phase === phase && (variant == null || c.variant === variant)
    && Object.entries(campi).every(([k, v]) => c[k] === v)));
  const nomeAudio = (c, v = 'nome') => prendi('squadra', v, { teamCode: c });
  const registra = (id, scena, da, entro, parti, fatto, extra = {}) => {
    if (!parti.length || parti.some(p => !p)) return;
    const durata = parti.reduce((tot, p, i) => tot + p.duration + (i ? pausaPartiPregara(parti[i - 1], p) : 0), 0);
    if (durata > entro - da - .12) return;
    cues.push({ id, scena, da, entro, parti, durata, priorita: extra.apertura ? 100 : fatto ? 65 : 35, speaker: parti[0].speaker, testo: fatto?.testo || parti.map(c => c.text).join(' '), fatto, ...extra });
  };
  const persona = g => archivio.nomi?.get(g?.identity);
  const fontiStorie = dati.storieLocali?.(al) ?? archivio.storiche ?? [];
  const audioStorie = new Map((archivio.storiche || []).map(s => [s.id, s.clip]));
  const schede = fontiStorie.filter(s => dataISO(s?.storia?.data) && s.storia.data <= al && fontiWeb(s.fonti)
    && s.storia.squadre?.length && s.storia.squadre.every(c => codici.includes(c)));
  const recentiStoria = dati.episodiRecenti || [];
  const scegliStoria = elenco => {
    const nuove = elenco.filter(s => !recentiStoria.includes(s.family));
    return varianteDi(nuove.length ? nuove : elenco);
  };
  const dirette = schede.filter(s => s.storia.squadre.length > 1);
  const preferite = dirette.length ? dirette : schede.filter(s => s.storia.competizione === competizione);
  const storia = scegliStoria(preferite.length ? preferite : schede);
  const profilo = scegliStoria(schede.filter(s => s.family !== storia?.family && s.storia.giocatore));
  const mettiStoria = s => s && indica('archivio', { id: s.id, testo: s.text, fonte: s.fonti, data: s.storia.data,
    squadre: s.storia.squadre, identity: s.storia.giocatore });
  const scheda = mettiStoria(storia), schedaAtleta = mettiStoria(profilo);
  // Un'indiscrezione registrata ha una fonte, una data e una scadenza. La
  // presenza del giocatore in una rosa diversa non costituisce una notizia.
  const identita = new Set(teams.flatMap(t => giocatori(t).map(g => codice(t) + ':' + g.id)));
  const stagione = Number.isInteger(carriera?.anno) ? carriera.anno + '-' + String(carriera.anno + 1).slice(-2) : dati.stagione;
  const notizie = notizieMercato.filter(c => ['notiziaConfermata', 'notiziaIndiscrezione'].includes(c.variant)
    && codici.includes(c.teamCode) && fontiWeb(c.fonti) && dataISO(c.data) && c.data <= al
    && (!c.stagione || !stagione || c.stagione === stagione)
    && Array.isArray(c.subjectIds) && c.subjectIds.some(id => identita.has(id))
    && (!c.scadenza || dataISO(c.scadenza) && al <= c.scadenza)
    && (c.variant !== 'notiziaIndiscrezione' || c.scadenza && /indiscrezion|potrebbe|non.{0,12}confermat|secondo|accostat/i.test(c.text)));
  const notizia = varianteDi(notizie), mercato = notizia && indica(notizia.variant === 'notiziaConfermata' ? 'trasferimento' : 'indiscrezione',
    { testo: notizia.text, fonte: notizia.fonti, data: notizia.data, squadra: notizia.teamCode });
  // Il saluto apre la trasmissione. La risposta e i nomi possono proseguire
  // sull'ingresso in vasca anche quando il primo MP3 arriva in ritardo.
  registra('saluto', 'tribuna', inizio.tribuna, inizio.ingresso + 2.5, [prendi('saluto')], null, { apertura: true });
  registra('risposta', 'tribuna', 1, inizio.secco + 2, [prendi('risposta')], null, { apertura: true, dopo: 'saluto' });
  const coppia = varianteDi(clip.filter(c => c.phase === 'ingresso' && c.variant === 'coppia'
    && c.teamCodes?.length === 2 && codici.every(t => c.teamCodes.includes(t))));
  const squadreAudio = coppia ? [coppia] : [nomeAudio(codici[0], 'prima'), nomeAudio(codici[1], 'seconda')];
  registra('ingresso', 'ingresso', inizio.ingresso, inizio.acqua, squadreAudio.every(Boolean) ? squadreAudio : [prendi('ingresso', 'standard')], null, { apertura: true });
  const incrocio = recenti.find(r => r.diretto);
  if (incrocio) {
    const margine = Math.abs(incrocio.golCasa - incrocio.golOspite);
    const lettura = prendi('precedente', margine === 0 ? 'pari' : margine === 1 ? 'stretto' : 'altro');
    registra('incrocio', 'secco', inizio.secco, inizio.acqua + 4, [lettura], incrocio, { priorita: 85 });
  } else if (scheda) {
    registra('precedente', 'secco', inizio.secco, inizio.acqua + 4, [audioStorie.get(storia.id)], scheda, { episodio: storia, priorita: 85 });
  }
  const risultato = ultime.find(r => r !== incrocio);
  // La regia mostra le squadre, i gol e gli eventuali rigori in ordine di referto.
  // Al microfono si legge il particolare della gara in un'unica presa.
  function aggiungiRisultato(r, id, scena, da, entro) {
    const lettura = prendi('referto', r.rigori ? 'rigori' : 'altro');
    if (!lettura || cues.some(c => c.parti.includes(lettura))) return;
    const valori = r.rigori ? [r.rigoriCasa, r.rigoriOspite] : [r.golCasa, r.golOspite];
    const cifre = valori.map((value, i) => prendi('punteggio', i ? 'secondo' : 'primo', { value }));
    if (cifre.every(Boolean)) registra(id, scena, da, entro, [lettura, ...cifre], r);
    if (!cues.some(c => c.id === id)) registra(id, scena, da, entro, [lettura], r);
  }
  if (risultato) aggiungiRisultato(risultato, 'risultato', 'acqua', inizio.acqua, inizio.presentazione + 5);
  const esterna = (Array.isArray(dati.rumors) ? dati.rumors : []).find(n => n?.stato === 'indiscrezione' && n.da !== n.a && n.da && n.a && n.identity?.startsWith(n.da + ':') && [n.da, n.a].some(c => codici.includes(c))
    && dataISO(n.data) && dataISO(n.scadenza) && n.data <= al && al <= n.scadenza && fontiWeb(n.fonti)
    && teams.some(t => giocatori(t).some(g => codice(t) + ':' + g.id === n.identity)));
  const soggetto = esterna && teams.flatMap(t => giocatori(t).map(g => ({ identity: codice(t) + ':' + g.id, nome: g.nomeIntero || g.nome })))
    .find(g => g.identity === esterna.identity);
  const voce = soggetto && indica('indiscrezione', { ...soggetto, squadra: esterna.a, data: esterna.data,
    fonte: esterna.fonti, testo: 'Indiscrezione · ' + soggetto.nome + ' accostato a ' + nome(esterna.a) });
  if (movimento) {
    const nomeGiocatore = persona(movimento);
    const annuncio = varianteDi(clip.filter(c => c.phase === 'mercato' && c.variant === 'confermato' && (nomeGiocatore || !c.text.endsWith('…'))));
    registra('trasferimento', 'rientro', inizio.rientro, inizio.linea - 3, nomeGiocatore ? [annuncio, nomeGiocatore] : [nomeAudio(movimento.a), annuncio], movimento);
  }
  else if (voce && persona(voce)) registra('indiscrezione', 'rientro', inizio.rientro, inizio.linea - 3, [prendi('mercato', 'indiscrezione'), persona(voce)], voce);
  else if (mercato) {
    const lettura = clip.find(c => c.id === notizia.id && c.text === notizia.text);
    registra('notizia', 'presentazione', inizio.presentazione + 2, inizio.rientro, [lettura], mercato, { priorita: 70 });
  }
  if (schedaAtleta && !movimento && !mercato && !voce) {
    // Una storia personale può accompagnare la sfilata e concludersi sul
    // primo piano del cinque, senza dover descrivere ogni gesto sul bordo.
    registra('atletaArchivio', 'presentazione', inizio.presentazione + 2, inizio.rientro,
      [audioStorie.get(profilo.id)], schedaAtleta, { episodio: profilo, priorita: 70 });
  }
  registra('acqua', 'acqua', inizio.acqua, inizio.presentazione + 1, [prendi('riscaldamento')], null, { facoltativo: true });
  const altra = ultime.find(r => risultato && r !== incrocio && r.competizione !== risultato.competizione);
  if (altra && !movimento && !mercato && !voce) aggiungiRisultato(altra, 'altraCompetizione', 'rientro', inizio.rientro, inizio.linea - 3);
  if (classifica) {
    const [a, b] = classifica.righe, scarto = Math.abs(a.punti - b.punti);
    const variante = !scarto ? 'pari' : scarto === 1 ? 'unPunto' : Math.min(a.posizione, b.posizione) === 1 ? 'primato' : null;
    if (variante) registra('classifica', 'rientro', inizio.rientro, inizio.linea - 3,
      [prendi('classifica', variante)], classifica, { priorita: 60 });
  }
  if (prossima && !cues.some(c => c.scena === 'rientro')) registra('calendario', 'rientro', inizio.rientro, inizio.linea - 3,
    [prendi('calendario', 'prossima')], prossima);
  const presenti = gioc.filter(g => persona(g));
  const osservati = presenti.length === 2 && presenti.every(p => p.titolare);
  const protagonisti = presenti.length ? { fonte: osservati ? 'formazione' : 'rosa',
    testo: presenti.map(p => p.nome).join(' · ') } : null;
  // Il lancio del cronista introduce la notizia che racconterà la seconda
  // voce. Un elenco di cognomi interposto la farebbe sembrare scollegata.
  const contributo = cues.some(c => c.id === 'atletaArchivio' || c.id === 'notizia');
  const presentazione = [prendi('presentazione', 'standard'), ...(contributo ? [] : presenti.map(persona))];
  registra('presentazione', 'presentazione', inizio.presentazione, inizio.cinque + 3, presentazione,
    contributo ? null : protagonisti, { priorita: 78 });
  // Dopo il racconto sull'atleta il cinque resta al pubblico e alle due file.
  registra('cinque', 'cinque', inizio.cinque, inizio.rientro + .25, [prendi('cinque', 'traAvversari')],
    null, { facoltativo: true, soloVivace: contributo });
  if (pronostico) {
    const previsione = pronostico.favorita ? prendi('pronostico', 'favorita', { teamCode: pronostico.favorita }) : prendi('pronostico', 'equilibrio');
    registra('pronostico', 'rientro', inizio.rientro + .12, inizio.linea - 3, [previsione], pronostico, { priorita: 48 });
  }
  registra('cerchio', 'cerchio', inizio.cerchio, inizio.linea - 3, [prendi('cerchio')], null, { facoltativo: true });
  registra('sprint', 'linea', inizio.linea + .45, DURATA_PREGARA - .35, [prendi('sprint')], null, { priorita: 95 });

  const cartelli = [];
  function cartello(da, entro, opzioni) {
    const fatto = opzioni.find(f => f && !cartelli.some(v => v.fatto === f));
    if (fatto) cartelli.push({ da, entro, fatto });
  }
  cartello(inizio.ingresso + .7, inizio.tuffo - .25, [incrocio, classifica, scheda, risultato, gioc[0]]);
  cartello(inizio.acqua + .25, inizio.presentazione - .25, [risultato, schedaAtleta, movimento, mercato, gioc[1]]);
  cartello(inizio.rientro + .25, inizio.cerchio + 3.2, [movimento, mercato, voce, altra, classifica, prossima, pronostico, schedaAtleta]);
  return { fatti, cues, cartelli };
}
