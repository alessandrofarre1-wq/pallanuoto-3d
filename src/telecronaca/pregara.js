import { FASI_PREGARA, DURATA_PREGARA } from '../pregara.js';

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
  if (codici.length !== 2 || !codici.every(Boolean) || codici[0] === codici[1]) return { fatti, cues };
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
      testo: (favorita ? nome(favorita) + ' favorita' : 'Confronto equilibrato') + ' · ' + valutazioni.join('–') });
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
    const durata = parti.reduce((s, p) => s + p.duration, 0) + (parti.length - 1) * .14;
    if (durata > entro - da - .12) return;
    cues.push({ id, scena, da, entro, parti, durata, speaker: parti[0].speaker, testo: fatto?.testo || parti.map(c => c.text).join(' '), fatto, ...extra });
  };
  const persona = g => archivio.nomi?.get(g?.identity);
  const schede = (archivio.storiche || []).filter(s => s?.storia?.data <= al && s.storia.squadre.every(c => codici.includes(c)));
  const dirette = schede.filter(s => s.storia.squadre.length > 1);
  const preferite = dirette.length ? dirette : schede.filter(s => s.storia.competizione === competizione);
  const storia = varianteDi(preferite.length ? preferite : schede);
  const scheda = storia && indica('archivio', { id: storia.id, testo: storia.text, fonte: storia.fonti, data: storia.storia.data, squadre: storia.storia.squadre });
  // Un'indiscrezione registrata ha una fonte, una data e una scadenza. La
  // presenza del giocatore in una rosa diversa non costituisce una notizia.
  const identita = new Set(teams.flatMap(t => giocatori(t).map(g => codice(t) + ':' + g.id)));
  const stagione = Number.isInteger(carriera?.anno) ? carriera.anno + '-' + String(carriera.anno + 1).slice(-2) : dati.stagione;
  const notizie = clip.filter(c => c.phase === 'mercato' && ['notiziaConfermata', 'notiziaIndiscrezione'].includes(c.variant)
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
  const squadreAudio = [nomeAudio(codici[0], 'prima'), nomeAudio(codici[1], 'seconda')];
  registra('ingresso', 'ingresso', inizio.ingresso, inizio.acqua, squadreAudio.every(Boolean) ? squadreAudio : [prendi('ingresso')], null, { apertura: true });
  if (scheda) registra('precedente', 'secco', inizio.secco, inizio.acqua + 2, [storia.clip], scheda, { episodio: storia });
  const risultato = ultime[0];
  function aggiungiRisultato(r, id, scena, da, entro) {
    const v = r.rigori ? (r.esito === 'vittoria' ? 'rigoriVittoria' : 'rigoriSconfitta') : r.esito;
    const esito = prendi('risultati', v), numero = r.reti.map((n, i) => prendi('punteggio', i ? 'secondo' : 'primo', { value: n }));
    const elementi = [prendi('competizione', r.competizione), nomeAudio(r.squadra)].filter(Boolean);
    // L'esito deve avere un soggetto udibile. I due numeri sono indivisibili.
    if (!nomeAudio(r.squadra) || !esito) return;
    const principali = [...elementi, esito, ...(numero.every(Boolean) ? numero : [])];
    const avversaria = [prendi('risultati', 'avversaria'), nomeAudio(r.squadra === r.casa ? r.ospite : r.casa)];
    if (avversaria.every(Boolean)) registra(id, scena, da, entro, [...principali, ...avversaria], r);
    if (!cues.some(c => c.id === id)) registra(id, scena, da, entro, principali, r);
  }
  if (risultato) aggiungiRisultato(risultato, 'risultato', 'acqua', inizio.acqua, inizio.presentazione + 1);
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
    registra('trasferimento', 'rientro', inizio.rientro, inizio.linea, nomeGiocatore ? [annuncio, nomeGiocatore] : [nomeAudio(movimento.a), annuncio], movimento);
  }
  else if (voce && persona(voce)) registra('indiscrezione', 'rientro', inizio.rientro, inizio.linea, [prendi('mercato', 'indiscrezione'), persona(voce)], voce);
  else if (mercato) {
    if (risultato) registra('notizia', 'rientro', inizio.rientro, inizio.linea, [notizia], mercato);
    else registra('notizia', 'acqua', inizio.acqua, inizio.presentazione, [notizia], mercato);
  }
  if (!risultato && !mercato && storia) {
    const altraStoria = varianteDi(schede.filter(s => s.family !== storia.family && s.storia.giocatore));
    if (altraStoria) registra('atletaArchivio', 'acqua', inizio.acqua, inizio.presentazione, [altraStoria.clip], {
      tipo: 'archivio', testo: altraStoria.text, fonte: altraStoria.fonti, data: altraStoria.storia.data,
    }, { episodio: altraStoria, soloVivace: true });
  }
  registra('acqua', 'acqua', inizio.acqua, inizio.presentazione, [prendi('riscaldamento')], null, { facoltativo: true });
  const altra = ultime.find(r => r.competizione !== risultato?.competizione);
  if (altra && !movimento && !mercato && !voce) aggiungiRisultato(altra, 'altraCompetizione', 'rientro', inizio.rientro, inizio.linea);
  if (prossima && !cues.some(c => c.scena === 'rientro')) registra('calendario', 'rientro', inizio.rientro, inizio.linea,
    [prendi('calendario', 'prossima'), prendi('competizione', prossima.competizione), nomeAudio(prossima.casa, 'prima'), nomeAudio(prossima.ospite, 'seconda')], prossima);
  const presenti = gioc.filter(g => persona(g));
  const osservati = presenti.length === 2 && presenti.every(p => p.titolare);
  const protagonisti = presenti.length ? { fonte: osservati ? 'formazione' : 'rosa',
    testo: presenti.map(p => p.nome + (osservati ? ' (' + p.valutazione + ')' : '')).join(' · ') } : null;
  registra('presentazione', 'presentazione', inizio.presentazione, inizio.cinque, [prendi('presentazione', 'standard'), ...presenti.map(persona)], protagonisti);
  // Il saluto è tra avversari. La voce può chiudere sull'inizio del rientro.
  registra('cinque', 'cinque', inizio.cinque, inizio.rientro + .25, [prendi('cinque', 'traAvversari')], null, { facoltativo: true });
  if (pronostico) {
    const previsione = pronostico.favorita ? prendi('pronostico', 'favorita', { teamCode: pronostico.favorita }) : prendi('pronostico', 'equilibrio');
    registra('pronostico', 'cerchio', inizio.cerchio, inizio.linea + .8, [previsione], pronostico);
  }
  registra('cerchio', 'cerchio', inizio.cerchio, inizio.linea, [prendi('cerchio')], null, { facoltativo: true });
  registra('sprint', 'linea', inizio.linea, DURATA_PREGARA - .1, [prendi('sprint')]);
  return { fatti, cues };
}
