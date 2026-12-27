import { FASI_PREGARA, DURATA_PREGARA, momentoPregara } from '../pregara-tempi.js';
import { dossierPregara } from './dossier-pregara.js';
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
  const dellaGara = risultati.filter(r => r.competizione === competizione);
  const perSquadra = codici.map(c => dellaGara.filter(r => r.casa === c || r.ospite === c));
  const gare = Math.min(5, ...perSquadra.map(partite => partite.length));
  let forma;
  if (gare) {
    const righe = perSquadra.map((partite, i) => {
      const c = codici[i];
      let fatti = 0, subiti = 0;
      for (const r of partite.slice(0, gare)) {
        const casa = r.casa === c;
        fatti += casa ? r.golCasa : r.golOspite;
        subiti += casa ? r.golOspite : r.golCasa;
      }
      return { codice: c, fatti: fatti / gare, subiti: subiti / gare };
    });
    forma = indica('forma', { competizione, nomeCompetizione: nomiGare[competizione] || competizione,
      fonte: dellaGara[0].fonte, gare, righe });
  }
  // Il reparto è quello in cui il giocatore parte oggi: una riserva promossa
  // titolare conta nel posto assegnato e non in quello naturale della scheda.
  const profili = teams.map(t => {
    const posti = Array.from({ length: 7 }, (_, i) => t.players?.find(p => p.i === i)?.scheda?.ovr);
    if (!posti.every(v => Number.isFinite(v) && v > 0 && v <= 100)) return null;
    const perimetro = Math.round(posti.slice(2, 6).reduce((somma, v) => somma + v, 0) / 4);
    return { codice: codice(t), valori: [posti[0], posti[6], posti[1], perimetro] };
  });
  const reparti = profili.every(Boolean) && indica('reparti', { righe: profili, fonte: 'valutazioni-titolari' });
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
  const durataParti = parti => parti.reduce((tot, p, i) => tot + p.duration + (i ? pausaPartiPregara(parti[i - 1], p) : 0), 0);
  const registra = (id, da, entro, parti, fatto, extra = {}) => {
    if (!parti.length || parti.some(p => !p) || !fatto && !extra.saluto) return;
    const durata = durataParti(parti);
    if (durata > entro - da - .12) return;
    cues.push({ id, scena: momentoPregara(da).fase, da, entro, parti, durata, priorita: 65,
      speaker: parti[0].speaker, testo: fatto?.testo || parti.map(c => c.text).join(' '), fatto, ...extra });
  };
  const persona = g => archivio.nomi?.get(g?.identity);
  const identita = new Set(teams.flatMap(t => giocatori(t).map(g => codice(t) + ':' + g.id)));
  const fontiStorie = dati.storieLocali?.(al) ?? archivio.storiche ?? [];
  const audioStorie = new Map((archivio.storiche || []).filter(s => s.clip?.text === s.text).map(s => [s.id, s.clip]));
  // Le schede concepite per l'azione a volte indicano il portatore con
  // «questa squadra». In studio il soggetto deve capirsi a occhi chiusi.
  const daStudio = s => s?.text && !/con la calotta di questa squadra|\b(?:da|a|di) (?:il|lo|i|gli) |\b(Singapore) \1\b/iu.test(s.text);
  const schede = fontiStorie.filter(s => daStudio(s) && dataISO(s?.storia?.data) && s.storia.data <= al && fontiWeb(s.fonti)
    && s.storia.squadre?.length && s.storia.squadre.every(c => codici.includes(c))
    && (!s.storia.giocatore || identita.has(s.storia.giocatore)));
  const storie = dossierPregara(schede, { codici, competizione, recenti: dati.episodiRecenti, variante });
  const fattoStoria = s => indica('archivio', { id: s.id, testo: s.text, fonte: s.fonti, data: s.storia.data,
    squadre: s.storia.squadre, identity: s.storia.giocatore });
  const episodi = storie.map(s => ({ storia: s, fatto: fattoStoria(s), registrazione: audioStorie.get(s.id) }));
  // Un'indiscrezione registrata ha una fonte, una data e una scadenza. La
  // presenza del giocatore in una rosa diversa non costituisce una notizia.
  const stagione = Number.isInteger(carriera?.anno) ? carriera.anno + '-' + String(carriera.anno + 1).slice(-2) : dati.stagione;
  const notizie = notizieMercato.filter(c => ['notiziaConfermata', 'notiziaIndiscrezione'].includes(c.variant)
    && codici.includes(c.teamCode) && fontiWeb(c.fonti) && dataISO(c.data) && c.data <= al
    && (!c.stagione || !stagione || c.stagione === stagione)
    && Array.isArray(c.subjectIds) && c.subjectIds.some(id => identita.has(id))
    && (!c.scadenza || dataISO(c.scadenza) && al <= c.scadenza)
    && (c.variant !== 'notiziaIndiscrezione' || c.scadenza && /indiscrezion|potrebbe|non.{0,12}confermat|secondo|accostat/i.test(c.text)));
  const notizia = varianteDi(notizie), mercato = notizia && indica(notizia.variant === 'notiziaConfermata' ? 'trasferimento' : 'indiscrezione',
    { testo: notizia.text, fonte: notizia.fonti, data: notizia.data, squadra: notizia.teamCode });
  // Il benvenuto è l'unico intervento privo di un fatto. Da qui in avanti
  // l'ordine è editoriale: ogni frase può proseguire attraverso i tagli del film.
  const benvenuti = clip.filter(c => c.variant === 'benvenuto'
    || ['pregara_saluto_standard_02', 'pregara_saluto_standard_03'].includes(c.id));
  registra('saluto', 0, 9.5, [varianteDi(benvenuti)], null, { apertura: true, saluto: true, priorita: 100 });
  const nomiGara = [nomeAudio(codici[0], 'prima'), nomeAudio(codici[1], 'seconda')];
  const torneoAudio = prendi('competizione', competizione);
  // La voce della competizione serve soltanto se la modalità la identifica.
  if (competizione && torneoAudio) nomiGara.push(torneoAudio);
  const incontro = indica('incontro', { fonte: 'partita', squadre: codici, testo: codici.map(nome).join(' – ') });
  registra('incontro', 1, 16, nomiGara, incontro, { apertura: true, priorita: 95 });

  const incrocio = recenti.find(r => r.diretto), risultato = ultime.find(r => r !== incrocio);
  const altra = ultime.find(r => risultato && r !== incrocio && r.competizione !== risultato.competizione);
  function aggiungiRisultato(r, id, da, entro) {
    const lettura = prendi('referto', r.rigori ? 'rigori' : 'altro');
    const valori = r.rigori ? [r.rigoriCasa, r.rigoriOspite] : [r.golCasa, r.golOspite];
    const cifre = valori.map((value, i) => prendi('punteggio', i ? 'secondo' : 'primo', { value }));
    // Chi ascolta deve poter attribuire il punteggio senza guardare il cartello.
    // Senza i nomi delle due squadre o le due cifre il referto resta in grafica.
    registra(id, da, entro, [nomeAudio(r.casa), nomeAudio(r.ospite), lettura, ...cifre], r, { priorita: 84 });
  }
  if (incrocio) {
    const margine = Math.abs(incrocio.golCasa - incrocio.golOspite);
    registra('incrocio', 6, 25, [prendi('precedente', margine === 0 ? 'pari' : margine === 1 ? 'stretto' : 'altro')], incrocio, { priorita: 91 });
  }
  if (risultato) aggiungiRisultato(risultato, 'risultato', 17, 40);
  const esterna = (Array.isArray(dati.rumors) ? dati.rumors : []).find(n => n?.stato === 'indiscrezione' && n.da !== n.a && n.da && n.a && n.identity?.startsWith(n.da + ':') && [n.da, n.a].some(c => codici.includes(c))
    && dataISO(n.data) && dataISO(n.scadenza) && n.data <= al && al <= n.scadenza && fontiWeb(n.fonti)
    && teams.some(t => giocatori(t).some(g => codice(t) + ':' + g.id === n.identity)));
  const soggetto = esterna && teams.flatMap(t => giocatori(t).map(g => ({ identity: codice(t) + ':' + g.id, nome: g.nomeIntero || g.nome })))
    .find(g => g.identity === esterna.identity);
  const voce = soggetto && indica('indiscrezione', { ...soggetto, squadra: esterna.a, data: esterna.data,
    fonte: esterna.fonti, testo: 'Indiscrezione · ' + soggetto.nome + ' accostato a ' + nome(esterna.a) });
  if (movimento) {
    const nomeGiocatore = persona(movimento);
    const annuncio = varianteDi(clip.filter(c => c.phase === 'mercato' && c.variant === 'confermato' && !c.text.endsWith('…')));
    if (nomeGiocatore) registra('trasferimento', 28, DURATA_PREGARA - 9,
      [nomeAudio(movimento.a), annuncio, nomeGiocatore], movimento, { priorita: 89 });
  } else if (voce && persona(voce)) registra('indiscrezione', 28, DURATA_PREGARA - 9,
    [prendi('mercato', 'indiscrezione'), persona(voce)], voce, { priorita: 88 });
  else if (mercato) registra('notizia', 28, DURATA_PREGARA - 9,
    [clip.find(c => c.id === notizia.id && c.text === notizia.text)], mercato, { priorita: 88 });
  if (altra && !movimento && !mercato && !voce) aggiungiRisultato(altra, 'altraCompetizione', 36, DURATA_PREGARA - 7);
  if (prossima) {
    const impegno = prendi('competizione', prossima.competizione);
    registra('calendario', DURATA_PREGARA - 16, DURATA_PREGARA - .6,
      [prendi('calendario', 'prossima'), nomeAudio(prossima.casa), nomeAudio(prossima.ospite), ...(impegno ? [impegno] : [])],
      prossima, { priorita: 60, facoltativo: true });
  }
  const registrazioni = episodi.filter(e => e.registrazione);
  const domande = clip.filter(c => c.phase === 'dossier' && c.variant === 'domanda');
  let domandeUsate = 0;
  for (const [i, e] of registrazioni.slice(0, 5).entries()) {
    const da = [5, 15, 25, 37, 47][i];
    const entro = Math.min(DURATA_PREGARA - .6, da + (i === 0 ? 21 : 24));
    const mirata = domande.find(c => c.scheda === e.storia.id);
    // Due scambi tra cronisti bastano. Negli altri intervalli si entra
    // direttamente nel racconto, anche se la partita ha molti precedenti.
    let gancio;
    if (domandeUsate < 2) {
      if (mirata) gancio = mirata;
      else if (!i && e.storia.storia.squadre.length === 2) {
        gancio = varianteDi(clip.filter(c => ['pregara_risultati_precedente_01', 'pregara_risultati_precedente_03'].includes(c.id)));
      }
      else if (e.fatto.identity) gancio = prendi('dossier', 'persona');
      else if (!i && ['club', 'leggenda'].includes(e.storia.storia.ambito)) gancio = prendi('dossier', 'club');
    }
    const conDomanda = gancio && durataParti([gancio, e.registrazione]) < entro - da - .12;
    if (conDomanda) domandeUsate++;
    registra('storia' + (i + 1), da, entro, conDomanda ? [gancio, e.registrazione] : [e.registrazione], e.fatto,
      { episodio: e.storia, priorita: 81 - i * 2, facoltativo: i === 4 });
  }
  if (classifica) {
    const [a, b] = classifica.righe, scarto = Math.abs(a.punti - b.punti);
    const variante = !scarto ? 'pari' : scarto === 1 ? 'unPunto' : Math.min(a.posizione, b.posizione) === 1 ? 'primato' : null;
    if (variante) registra('classifica', 36, DURATA_PREGARA - 3,
      [prendi('classifica', variante)], classifica, { priorita: 87 });
  }
  if (pronostico) {
    const previsione = pronostico.favorita ? prendi('pronostico', 'favorita', { teamCode: pronostico.favorita }) : prendi('pronostico', 'equilibrio');
    registra('pronostico', DURATA_PREGARA - 12, DURATA_PREGARA - .35, [previsione], pronostico, { priorita: 55 });
  }

  // Il cartello contiene solo colonne del referto. La frase incisa e la sua
  // durata appartengono alla voce e non entrano nella sovrimpressione.
  const campi = {
    forma: ['righe','gare','competizione','nomeCompetizione'], reparti: ['righe'],
    risultato: ['casa','ospite','golCasa','golOspite','rigori','rigoriCasa','rigoriOspite','diretto'],
    giocatore: ['squadra','identity','nome'], classifica: ['righe'],
    pronostico: ['valutazioni'], calendario: ['casa','ospite','competizione'],
  };
  const cartelli = [], mostrati = new Set();
  function cartello(da, entro, opzioni) {
    const f = opzioni.find(v => v && !mostrati.has(v));
    if (!f) return;
    mostrati.add(f);
    const fatto = { tipo: f.tipo };
    for (const k of campi[f.tipo]) fatto[k] = f[k];
    if (f.tipo === 'calendario') fatto.competizione = nomiGare[f.competizione] || f.competizione;
    cartelli.push({ da, entro, fatto });
  }
  cartello(inizio.ingresso + .45, inizio.secco - .85, [incrocio, classifica, risultato, gioc[0], pronostico]);
  cartello(inizio.secco - .65, inizio.tuffo - .15, [forma, reparti, risultato, gioc[1], classifica, pronostico]);
  cartello(inizio.rientro + .25, inizio.cerchio + 3.2, [altra, prossima, classifica, pronostico, gioc[0]]);
  return { fatti, cues, cartelli };
}
