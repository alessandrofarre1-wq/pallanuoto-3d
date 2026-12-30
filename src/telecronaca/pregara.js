import { FASI_PREGARA, DURATA_PREGARA, momentoPregara } from '../pregara-tempi.js';
import { dossierPregara } from './dossier-pregara.js';
import { pausaFraIncisioni, rispostaAllaDomanda } from './regia.js';
import { identitaDaReferto, precedentiDocumentati, prestazioniDocumentate } from './precedenti-documentati.js';
import { lettureProfili } from './profili-giocatori.js';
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

export function pausaPartiPregara(prima, dopo) {
  if (rispostaAllaDomanda(prima) || prima.phase === 'punteggio' && dopo.phase === 'punteggio') return pausaFraIncisioni(prima, dopo) / 1000;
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
      const carriera = prestazioniDocumentate(squadra,giocatore.id,gara.stagione,al,avversaria,giocatore.nomeIntero || giocatore.nomeCompleto || '');
      const referti = carriera.referti.filter(r => r.competizione === gara.competizione && r.gol > 0);
      const reti = referti.reduce((totale,r) => totale + r.gol,0);
      if (reti > (migliore?.gol || 0)) migliore = { giocatore, gol:reti, referti };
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
  const nomeAudio = (c, v = 'nome') => prendi('squadra', v, { teamCode: c });
  const durataParti = parti => parti.reduce((tot, p, i) => tot + p.duration + (i ? pausaPartiPregara(parti[i - 1], p) : 0), 0);
  const registra = (id, da, entro, parti, fatto, extra = {}) => {
    if (!parti.length || parti.some(p => !p) || !fatto && !extra.saluto) return;
    const durata = durataParti(parti);
    if (durata > entro - da - .12) return;
    cues.push({ id, scena: momentoPregara(da).fase, da, entro, parti, durata, priorita: 65,
      speaker: parti[0].speaker, testo: fatto?.testo || parti.map(c => c.text).join(' '), fatto, ...extra });
  };
  const identita = new Set(teams.flatMap(t => giocatori(t).map(g => codice(t) + ':' + g.id)));
  const fontiStorie = dati.storieLocali?.(alArchivio) ?? archivio.storiche ?? [];
  const audioStorie = new Map((archivio.storiche || []).filter(s => s.clip?.text === s.text).map(s => [s.id, s.clip]));
  // Le schede concepite per l'azione a volte indicano il portatore con
  // «questa squadra». In studio il soggetto deve capirsi a occhi chiusi.
  const daStudio = s => s?.text && !/con la calotta di questa squadra|\b(?:da|a|di) (?:il|lo|i|gli) |\b(Singapore) \1\b/iu.test(s.text);
  const schede = fontiStorie.filter(s => daStudio(s) && dataISO(s?.storia?.data) && s.storia.data < alArchivio && fontiWeb(s.fonti)
    && (!s.storia.pubblicazione || s.storia.pubblicazione <= alArchivio)
    && s.storia.squadre?.length && s.storia.squadre.every(c => codici.includes(c))
    && (!s.storia.giocatore || identita.has(s.storia.giocatore)));
  const fineNomiGara = 16, staccoDopoNomi = .5;
  const maxDurataDialogo = DURATA_PREGARA - .6 - fineNomiGara - staccoDopoNomi;
  const domande = new Map();
  for (const c of clip) {
    const risposta = rispostaAllaDomanda(c);
    const replica = audioStorie.get(risposta);
    if (risposta && c.speaker === 'play_by_play' && replica?.speaker === 'analyst'
      && durataParti([c,replica]) <= maxDurataDialogo - .12) domande.set(risposta,c);
  }
  const storie = dossierPregara(schede, { codici, competizione, recenti: dati.episodiRecenti, variante, domande, ultimoDialogo: dati.ultimoDialogo });
  const fattoStoria = s => indica('archivio', { id: s.id, testo: s.text, fonte: s.fonti, data: s.storia.data,
    squadre: s.storia.squadreIncontro || s.storia.squadre, identity: s.storia.giocatore });
  const episodi = storie.map(s => ({ storia: s, fatto: fattoStoria(s), registrazione: audioStorie.get(s.id) }));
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
  registra('incontro', 1, fineNomiGara, nomiGara, incontro, { apertura: true, priorita: 95 });

  const incrocio = risultati[0] || documentati[0];
  const altri = documentati.filter(r => r !== incrocio);
  const stagioniPassate = altri.filter(r => r.stagione !== incrocio?.stagione);
  const risultato = risultati[1] || (stagioniPassate.length ? varianteDi(stagioniPassate) : varianteDi(altri));
  function aggiungiRisultato(r,id,da,entro) {
    const diArchivio = Array.isArray(r.fonte);
    // Solo il calendario giocato permette di dire «l'ultima volta». Per un
    // archivio parziale si indica il confronto documentato e la sua stagione.
    const recente = id === 'incrocio' && !diArchivio;
    const stagione = r.stagione && (diArchivio || r.quando == null) && (prendi('edizione',r.competizione+'-'+r.stagione)
      || prendi('stagioneBreve',r.stagione.replace(/[–—]/g,'-')));
    let racconto;
    if (diArchivio) {
      const presa = prendi('cronacaPrecedente',r.id), inciso = presa?.referto;
      const coincide = inciso && ['data','casa','ospite','golCasa','golOspite','rigoriCasa','rigoriOspite']
        .every(k => (inciso[k] ?? null) === (r[k] ?? null));
      if (coincide && (inciso.giocatori || []).every(p => {
        const tabella = p.campo === 'parate' ? r.portieri : r.marcatori;
        const atleta = giocatori(teams.find(t => codice(t) === p.squadra)).find(g => g.id === p.id);
        return tabella?.some(m => m.squadra === p.squadra && identitaDaReferto(atleta,m) && m[p.campo] === p.numero);
      })) racconto = presa;
    }
    const valori = r.rigori ? [r.rigoriCasa, r.rigoriOspite] : [r.golCasa, r.golOspite];
    const [casa, ospite] = valori;
    const ordine = casa >= ospite ? valori : [ospite, casa];
    const esito = casa === ospite ? prendi('esitoPrecedente', 'pari') :
      prendi('esitoPrecedente', 'vince', {teamCode: casa > ospite ? r.casa : r.ospite});
    // «In quel confronto» non può rimandare alla risposta su una gara diversa.
    // Se abbiamo già un dialogo, qui serve un'edizione precisa o la presa intera.
    if (!racconto && !stagione && (apreConDialogo || diArchivio && registrazioni.length)) return;
    const quando = stagione || prendi('esitoPrecedente', recente ? 'ultimo' : 'archivio');
    const parti = racconto ? [racconto] : [quando, ...(r.rigori ? [prendi('esitoPrecedente','rigori')] : []), esito,
      ...ordine.map((value,i) => prendi('punteggio',i ? 'secondo' : 'primo',{value}))];
    registra(id,da,entro,parti,r,{priorita:recente ? 93 : id === 'incrocio' ? 90 : 79});
    // Il nome e la coda si sentono solo dopo che è andato in voce il relativo
    // referto. Identità e squadra impediscono di attribuire gol a un omonimo.
    if (!r.marcatori?.length || !archivio.nomi || !cues.some(c => c.id === id)) return;
    const convocati = r.marcatori.flatMap(m => {
      const squadra = teams.find(t => codice(t) === m.squadra);
      const atleta = giocatori(squadra).find(g => identitaDaReferto(g,m));
      if (!atleta || !Number.isInteger(m.gol) || m.gol < 1
          || racconto?.referto.giocatori?.some(p => p.squadra === m.squadra && p.id === m.id && p.campo === 'gol')) return [];
      const identity = m.squadra + ':' + m.id;
      const nome = archivio.nomi.get(identity), chiusura = prendi('marcatorePrecedente',String(m.gol));
      return nome && chiusura ? [{m,atleta,identity,nome,chiusura}] : [];
    });
    const scelto = varianteDi(convocati);
    if (!scelto) return;
    const {m,atleta,identity,nome,chiusura} = scelto;
    const fatto = indica('prestazionePrecedente',{fonte:r.fonte,idGara:r.id,data:r.data,stagione:r.stagione,
      squadre:[r.casa,r.ospite],identity,gol:m.gol,testo:(atleta.nomeIntero || atleta.nome)+' · '+m.gol+' gol'});
    registra(id+'-marcatore',da+.25,Math.min(entro+12,DURATA_PREGARA-.5),[nome,chiusura],fatto,
      {dopo:id,priorita:id === 'incrocio' ? 94 : 80});
  }
  // Se lo studio apre con un episodio della stessa gara, il cartello può dare
  // il risultato mentre la voce spiega la scelta o il gesto che l’ha decisa.
  const registrazioni = episodi.filter(e => e.registrazione);
  const apreConDialogo = domande.has(registrazioni[0]?.storia.id);
  const dateInVoce = new Set(registrazioni.map(e => e.fatto.data));
  const daLeggere = [incrocio, risultato].find(r => r && !(Array.isArray(r.fonte) && dateInVoce.has(r.data)));
  if (daLeggere) aggiungiRisultato(daLeggere, daLeggere === incrocio ? 'incrocio' : 'risultato', 6, 39);
  for (const [i, e] of registrazioni.entries()) {
    const da = [5, 15, 25, 37, 47][i];
    const domanda = i === 0 && domande.get(e.storia.id);
    const aperturaEditoriale = i === 0 && (e.storia.storia.genere || domanda);
    const durataDialogo = domanda && durataParti([domanda,e.registrazione]);
    // Anche con nomi e torneo lunghi rimane un'intera finestra per la risposta.
    const entro = Math.min(DURATA_PREGARA - .6, Math.max(da + (aperturaEditoriale ? 31 : i === 0 ? 21 : 24),
      durataDialogo ? fineNomiGara + staccoDopoNomi + durataDialogo + .12 : 0));
    const dialogo = !!domanda;
    if (!dialogo && e.storia.storia.soloInDialogo) continue;
    registra('storia' + (i + 1), da, entro, dialogo ? [domanda, e.registrazione] : [e.registrazione], e.fatto,
      { episodio: e.storia, priorita: dialogo ? 94 : aperturaEditoriale ? 92 : 81 - i * 2, facoltativo: i === 4 });
  }
  if (archivio.nomi?.size && clip.some(c => c.phase === 'profiloPrecedenti')) {
    const giaRaccontati = new Set(cues.map(c => c.fatto?.identity).filter(Boolean));
    const profili = lettureProfili({ teams, competizione, al: alArchivio, nomi: archivio.nomi, prendi, giaRaccontati });
    const referto = cues.find(c => c.fatto === daLeggere);
    // Una stessa edizione basta nominarla una volta. Prima si cerca tra i
    // profili di altre stagioni; se servono entrambi i fatti, il risultato
    // resta nel cartello e il totale del giocatore conserva l'anno in voce.
    const altraLettura = profili.filter(p => !referto || !p.parti.includes(referto.parti[0]));
    const proposta = varianteDi(altraLettura.length ? altraLettura : profili);
    if (proposta) {
      registra('profilo-scontri-diretti', 18, DURATA_PREGARA - .6, proposta.parti,
        indica('profiloScontriDiretti', proposta.fatto), { priorita: 69 });
      if (referto && !altraLettura.length && cues.some(c => c.id === 'profilo-scontri-diretti')) {
        if (registrazioni.length) {
          for (let i = cues.length - 1; i >= 0; i--) {
            if (cues[i] === referto || cues[i].dopo === referto.id) cues.splice(i,1);
          }
        } else {
          const richiamo = prendi('esitoPrecedente', 'archivio');
          if (richiamo) {
            referto.parti = [richiamo, ...referto.parti.slice(1)];
            referto.durata = durataParti(referto.parti);
          }
        }
      }
    }
  }
  if (classifica) {
    const [a, b] = classifica.righe, scarto = Math.abs(a.punti - b.punti);
    const variante = !scarto ? 'pari' : scarto === 1 ? 'unPunto' : Math.min(a.posizione, b.posizione) === 1 ? 'primato' : null;
    if (variante) registra('classifica', 36, DURATA_PREGARA - 3,
      [prendi('classifica', variante)], classifica, { priorita: 87 });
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
  return { fatti, cues, cartelli };
}
