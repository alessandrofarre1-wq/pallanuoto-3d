import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { catalogoPartita, chiaveRosa } from '../src/telecronaca/catalogo-partita.js';
import { FREQUENZE, REGIA } from '../src/telecronaca/avvio.js';
import { rispostaAllaDomanda } from '../src/telecronaca/regia.js';
import { snapshotMatch } from '../src/telecronaca/contesto.js';
import { createCommentaryEngine } from '../src/telecronaca/engine.js';
import { creaProposteStoriche, EVENTO_STORICO, finestraStoricaValida, memoriaEpisodi, preferenzaStorica, schedaStoricaAmmessa } from '../src/telecronaca/storico.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const schedeStoriche = json('src/telecronaca/dati/schede-storiche.json');
const audioStorico = json('src/telecronaca/dati/audio-storico.json');
const nazionali = json('src/dati/squadre.json').squadre.map(s => s.codice);
const club = json('src/dati/club.json').club.map(s => s.codice);
const { LEGGENDE: leggende } = await import('../src/dati/leggende.js');
const db = json('src/dati/rose-db.json').tutti;
const squadra = (codice, idx) => ({ codice, idx, dir: idx ? -1 : 1, name: codice, score: 0, players: [], rosa: db[codice] || [] });
const teams = [squadra('ITA', 0), squadra('HUN', 1)];
const pack = (extra = {}) => catalogoPartita({ teams, nazionali, club, leggende, schedeStoriche, audioStorico, ...extra });
const selected = pack();
const ids = righe => righe.map(p => p.id).sort();
const precedente = 'storico_ita_hun_parigi', personale = 'storico_ita_difulvio_doha';
const trova = id => { const p = selected.storiche.find(x => x.id === id); assert.ok(p, id); return p; };
const attivo = trova(personale);

// Catalogo e file reali: ogni narrazione ha una fonte, una data e una sola clip
// locale con la stessa trascrizione. La tabella degli eventi rimane separata.
const disponibili = new Map(audioStorico.clips.map(c => [c.phraseId, c]));
assert.equal(disponibili.size, audioStorico.clips.length);
assert.equal(disponibili.size, schedeStoriche.schede.length);
const studio = json('src/telecronaca/dati/audio-pregara.json').clips;
const domande = new Map();
for (const clip of studio) {
  const id = rispostaAllaDomanda(clip);
  if (!id) continue;
  assert.ok(disponibili.has(id), 'La risposta alla domanda deve essere incisa: ' + clip.id);
  assert.equal(clip.speaker, 'play_by_play', clip.id);
  assert.equal(clip.voice, 'Algieba', clip.id);
  const bytes = read('public/' + clip.url.replace(/^\.?\//, ''));
  assert.equal(bytes.length, clip.bytes, clip.id);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), clip.sha256, clip.id);
  domande.set(id,clip);
}
const oggi = new Date().toISOString().slice(0, 10);
for (const s of schedeStoriche.schede) {
  const clip = disponibili.get(s.id);
  assert.ok(clip, s.id); assert.equal(clip.text, s.testo); assert.equal(clip.event, EVENTO_STORICO);
  assert.equal(clip.speaker, 'analyst'); assert.equal(clip.voice, 'Orus'); assert.ok(clip.duration > 0);
  assert.ok(s.fonti.length); assert.ok(s.fonti.every(f => new URL(f).protocol === 'https:'));
  assert.equal(new Date(s.data + 'T00:00:00Z').toISOString().slice(0, 10), s.data); assert.ok(s.data <= oggi);
  const bytes = read('public/' + clip.url.replace(/^\.?\//, ''));
  assert.equal(bytes.length, clip.bytes); assert.equal(createHash('sha256').update(bytes).digest('hex'), clip.sha256);
  if (s.soloInDialogo) assert.ok(domande.has(s.id), 'Risposta senza domanda registrata: ' + s.id);
  if (s.riscontroTiri) {
    const { categoria, squadre } = s.riscontroTiri;
    assert.ok(['superiorità','contropiede','centro','entrata','sei metri','rigore'].includes(categoria),s.id);
    assert.deepEqual(Object.keys(squadre).sort(),[...s.squadre].sort(),s.id);
    for (const { gol, tiri, golTotali } of Object.values(squadre)) {
      assert.ok([gol,tiri,golTotali].every(Number.isSafeInteger) && gol >= 0 && gol <= tiri && gol <= golTotali,s.id);
    }
  }
  if (s.giocatore) {
    const [codice, id] = s.giocatore.split(':'); assert.ok(s.squadre.includes(codice));
    const lista = s.ambito === 'leggenda' ? leggende.find(l => l.codice === codice)?.giocatori
      : s.ambito === 'club' ? json('src/dati/club.json').club.find(c => c.codice === codice)?.giocatori : db[codice];
    assert.ok(lista?.some((p, i) => p.id === id || (s.ambito === 'club' && (p.db || ('club-' + codice + '-' + (i + 1))) === id)), s.id);
  }
}
assert.deepEqual(ids(selected.storiche), ids(selected.manifest.clips));
// Ogni pezzo di redazione può entrare davvero nella partita di cui parla.
// Il dossier può usare solo quanto pubblicato, con gli interpreti convocati.
const societa = new Map(json('src/dati/club.json').club.map(c => [c.codice,c]));
const anagrafe = new Map(Object.values(db).flat().map(g => [g.id,g]));
const redazione = schedeStoriche.schede.filter(s => s.titoliFonti);
const indiceCrediti = new Set(json('src/dati/crediti-referti.json').archivio.flatMap(g => g.fonti.map(f => f.url)));
const chiaveIncontro = codici => [...codici].sort().join('|');
const servizi = studio.filter(c => c.phase === 'servizio');
const saluti = studio.filter(c => c.phase === 'incontroIntero');
const copertura = new Set(servizi.map(c => chiaveIncontro(c.squadre)));
const accoglienza = new Set(saluti.map(c => c.variant));
const ricevute = new Set();
for (const c of [...servizi, ...saluti]) {
  assert.equal(c.source.provider, 'fal.ai', c.id);
  assert.ok(c.source.requestId && !ricevute.has(c.source.requestId), 'Presa originale per ' + c.id);
  ricevute.add(c.source.requestId);
  assert.doesNotMatch(c.text, /https?:|SwimSwam|Waterpolo People|Total Waterpolo|Waterpolo 360|Nuoto\.com|OA Sport/i);
}
for (const c of servizi) {
  assert.equal(new Set(c.squadre).size, 2, c.id);
  assert.ok(accoglienza.has(chiaveIncontro(c.squadre)), c.id);
  assert.ok(c.turni.length >= 2 && c.turni.every((t,i) => t.testo.trim() && t.voce === (i % 2 ? 'Orus' : 'Algieba')), c.id);
  assert.equal(c.text, c.turni.map(t => t.testo).join(' '), c.id);
  assert.ok(c.fonti.length > 0 && c.fonti.length === c.titoliFonti.length, c.id);
  for (const url of c.fonti) assert.ok(indiceCrediti.has(url), c.id + ' ' + url);
  if (c.origine) {
    const originale = schedeStoriche.schede.find(s => s.id === c.origine);
    assert.ok(originale && chiaveIncontro(originale.squadre) === chiaveIncontro(c.squadre), c.id);
    assert.equal(c.data, originale.data, c.id);
    assert.equal(c.giocatore, originale.giocatore, c.id);
    assert.ok(c.pubblicato >= (originale.disponibileDal || originale.pubblicato || originale.data), c.id);
  }
  if (c.duello) {
    assert.equal(c.duello.length, 2, c.id);
    assert.equal(chiaveIncontro(c.duello.map(p => p.squadra)), chiaveIncontro(c.squadre), c.id);
    assert.ok(c.duello.every(p => p.id && p.nome), c.id);
  }
}
for (const s of schedeStoriche.schede.filter(s => s.squadre.length === 2 && domande.has(s.id))) {
  assert.ok(copertura.has(chiaveIncontro(s.squadre)), 'Servizio intero per ' + s.squadre.join('–'));
}

const gareUfficiali = new Map(json('src/telecronaca/dati/precedenti-documentati.json').map(g => [g.id,g]));
assert.ok(redazione.some(s => s.genere === 'intervista'));
for (const s of redazione) {
  const formazioni = s.squadre.map((c,i) => {
    const t = squadra(c,i);
    if (societa.has(c)) t.rosa = societa.get(c).giocatori.map((p,j) => p.db ? anagrafe.get(p.db) : {...p,id:'club-'+c+'-'+(j+1)});
    return t;
  });
  const selezione = (teams,al) => pack({teams,al,schedeStoriche:{schede:[s]},audioStorico:{clips:[disponibili.get(s.id)]}}).storiche;
  assert.equal(s.fonti.length,s.titoliFonti.length,s.id);
  if (s.riscontro) {
    const r = s.riscontro, gara = gareUfficiali.get(r.gara);
    assert.equal(s.giocatore,r.squadra+':'+r.giocatore);
    assert.deepEqual(s.squadre,[gara.casa,gara.ospite]);
    assert.equal(s.data,gara.data);
    if (gara.pubblicato) assert.ok((s.disponibileDal || s.pubblicato) >= gara.pubblicato,s.id);
    const tabella = r.campo === 'parate' ? gara.portieri : gara.marcatori;
    const dato = tabella.find(p => p.id === r.giocatore && p.squadra === r.squadra);
    assert.equal(dato[r.campo],r.numero,s.id);
    if (r.campo === 'parate') assert.equal(dato.tiriInPorta,r.tiriInPorta,s.id);
  }
  if (s.riscontroIndividuale) {
    const prova = s.riscontroIndividuale;
    assert.equal(s.giocatore, prova.squadra + ':' + prova.giocatore, s.id);
    assert.ok(prova.nomeReferto && prova.ruolo && s.fonti.includes(prova.fonte), s.id);
    assert.ok(Object.values(prova.statistiche).every(v => Number.isSafeInteger(v) && v >= 0), s.id);
    if (prova.tipo === 'tiri') assert.ok(prova.statistiche.segnati <= prova.statistiche.tiri, s.id);
    if (prova.tipo === 'parate') assert.ok(prova.statistiche.parate <= prova.statistiche.inPorta, s.id);
    if (prova.tipo === 'rigore') assert.ok(prova.statistiche.quarto >= 1 && prova.statistiche.quarto <= 4, s.id);
  }
  if (s.genere === 'intervista') {
    assert.ok(s.intervista.persona && s.intervista.ruolo,s.id);
    assert.equal(s.intervista.forma,'parafrasi',s.id);
  }
  for (const fonte of s.fonti) assert.ok(indiceCrediti.has(fonte),fonte);
  assert.doesNotMatch(s.testo,/https?:|SwimSwam|Waterpolo People|Total Waterpolo|Waterpolo 360|Nuoto\.com|OA Sport/i);
  assert.equal(selezione(formazioni,oggi)[0]?.id,s.id);
  assert.deepEqual(selezione(formazioni,s.data),[]);
  const pubblicata = s.disponibileDal || s.pubblicato;
  assert.ok(pubblicata >= s.data && pubblicata <= oggi,s.id);
  if (pubblicata > s.data) {
    const vigilia = new Date(Date.parse(pubblicata+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    assert.deepEqual(selezione(formazioni,vigilia),[]);
  }
  const altra = (societa.has(s.squadre[1]) ? club : nazionali).find(c => !s.squadre.includes(c));
  assert.deepEqual(selezione([formazioni[0],squadra(altra,1)],oggi),[]);
  if (s.giocatore?.includes(':club-')) {
    const sostituzione = formazioni.map(t => ({...t,rosa:t.rosa.map(p => ({...p,nomeIntero:'Altro atleta',nomeCompleto:'Altro atleta'}))}));
    assert.deepEqual(selezione(sostituzione,oggi),[],'Un posto in rosa riassegnato non autorizza il ricordo');
  }
}
// Il vecchio archivio usa un posto in rosa per Mezzarobba. Un salvataggio
// con un altro atleta nello stesso posto non deve presentarlo con il suo nome.
const storiaTrieste = 'storico_a1_20210515_trieste_ortigia_giocatore';
const idTrieste = 'club-TRI-10';
const giocatoreTrieste = { ...societa.get('TRI').giocatori[9], id: idTrieste };
const presenteNelDossier = atleta => pack({ teams: [
  { ...squadra('TRI', 0), rosa: [atleta] }, squadra('ORT', 1),
] }).storiche.some(s => s.id === storiaTrieste);
assert.ok(presenteNelDossier(giocatoreTrieste));
assert.equal(presenteNelDossier({ ...giocatoreTrieste, nome: 'Altro', nomeIntero: 'Altro atleta' }), false);

assert.ok(!selected.storiche.some(p => p.storia.squadre.includes('CRO')));
assert.ok(!pack({ al: '2024-01-01' }).storiche.some(p => p.id === precedente));
assert.ok(!pack({ teams: [teams[1], squadra('CRO', 0)] }).storiche.some(p => p.id === precedente));
for (const codice of ['RN09', 'PRO']) assert.deepEqual(pack({ teams: [teams[0], squadra(codice, 1)] }).manifest.clips, []);
assert.notEqual(chiaveRosa([{ codice: 'RN09' }]), chiaveRosa([{ codice: 'PRO' }]));
const ridotta = { ...teams[0], rosa: teams[0].rosa.filter(p => 'ITA:' + p.id !== attivo.subject.id) };
assert.ok(!pack({ teams: [ridotta, teams[1]] }).manifest.clips.some(p => p.id === personale));
assert.deepEqual(pack({ audioStorico: { clips: [{ ...disponibili.get(precedente), text: 'Una trascrizione differente.' }] } }).storiche, []);

const corpo = (team, p, x) => ({ team, scheda: p, name: p.nome, x, z: 0, uid: p.id, isGK: p.ruolo === 0 });
const diFulvio = corpo(teams[0], teams[0].rosa.find(p => 'ITA:' + p.id === attivo.subject.id), 0);
const avversario = corpo(teams[1], teams[1].rosa.find(p => p.ruolo !== 0), 5);
teams[0].players = [diFulvio]; teams[1].players = [avversario];
const game = { state: 'play', possTeam: teams[0], clock: 160, shot: 23, period: 1, time: 20 };
const ball = { state: 'held', holder: diFulvio };
const snapshot = (args = {}) => snapshotMatch({ teams, game, ball, generation: 1, halfLength: 12.5, ...args });
const quiete = snapshot();
assert.equal(quiete.historyWindow, 'quiet');
const verificaPericolo = args => assert.equal(snapshot(args).historyWindow, null);
for (const stato of ['menu', 'countdown', 'paused', 'over']) verificaPericolo({ game: { ...game, state: stato } });
for (const modifica of [{ penalty: {} }, { rigoreDifferito: true }, { sfida: true }, { shot: 8 }, { period: 4, clock: 60 }]) {
  verificaPericolo({ game: { ...game, ...modifica } });
}
for (const azione of ['controfuga', 'superiorita']) verificaPericolo({ azione });
for (const modifica of [{ charging: true }, { x: 8.5 }, { freeThrow: true }]) verificaPericolo({ ball: { ...ball, holder: { ...diFulvio, ...modifica } } });
verificaPericolo({ ball: { state: 'flight', kind: 'shot' } });
verificaPericolo({ replay: { fase: 'replay', id: 1, remainingMs: 2000 } });
verificaPericolo({ highlight: { id: 'rete' } });
avversario.x = 1; verificaPericolo({}); avversario.x = 5;
avversario.excluded = true; verificaPericolo({}); avversario.excluded = false;
const scarico = { state: 'flight', kind: 'pass', shooter: diFulvio, target: { ...diFulvio, x: -3 }, x: -1, z: 0 };
assert.equal(snapshot({ ball: scarico }).historyWindow, 'quiet');
verificaPericolo({ ball: { ...scarico, target: { ...diFulvio, x: 8 } } });
verificaPericolo({ ball: { ...scarico, shooter: avversario } });
verificaPericolo({ ball: { ...scarico, target: { ...diFulvio, x: 3.8 } } });
const attesa = snapshot({ game: { ...game, state: 'stop', cambiLiberi: true, timer: 2.2 }, ball: { state: 'dead' } });
assert.equal(attesa.historyWindow, 'restart');
const altraRicezione = { ...quiete, ball: { ...quiete.ball, holder: { identity: 'ITA:altro' } } };
const senzaProtagonista = { ...quiete, teams: quiete.teams.map(t => ({ ...t, players: [] })) };
const proponi = creaProposteStoriche(selected.storiche);
assert.equal(proponi({ ...quiete, playedSeconds: 0 }, 0), null);
assert.equal(proponi({ ...quiete, historyWindow: null }, 3500), null);
const evento = proponi(quiete, 7500);
assert.ok(evento.facts.includes('history.card:' + personale));
assert.equal(proponi(quiete, 8500), null);
assert.ok(!proponi(altraRicezione, 16000).facts.includes('history.card:' + personale));
assert.ok(!proponi(senzaProtagonista, 24500).facts.includes('history.card:' + personale));
assert.ok(finestraStoricaValida(evento, quiete));
assert.equal(finestraStoricaValida(evento, attesa), false);
assert.equal(finestraStoricaValida(evento, { ...quiete, possession: 1 }), false);
assert.equal(schedaStoricaAmmessa(attivo, altraRicezione, [], 7800), false);
assert.equal(schedaStoricaAmmessa(attivo, quiete, [{ eventType: EVENTO_STORICO, phraseId: attivo.id, period: 1, time: 40 }], 100000), false);

// Uno stesso episodio può essere documentato con due battute diverse, per esempio
// dal punto di vista dell’Italia e della Croazia. Non si racconta due volte.
const avversarie = [squadra('ITA', 0), squadra('CRO', 1)];
const finaleDoha = pack({ teams: avversarie }).storiche.filter(p => p.family === 'storia:finale_doha_2024' && !p.storia.giocatore);
assert.ok(finaleDoha.length >= 2);
const contestoDoha = { ...attesa, teams: avversarie, period: 2 };
assert.ok(schedaStoricaAmmessa(finaleDoha[1], contestoDoha, [], 90000));
assert.equal(schedaStoricaAmmessa(finaleDoha[1], contestoDoha, [{ eventType: EVENTO_STORICO,
  phraseId: finaleDoha[0].id, family: finaleDoha[0].family, period: 1, time: 0 }], 90000), false);

// Prima occasione davvero libera, precedente diretto prioritario. Nel periodo
// seguente ottiene spazio il portatore pertinente, poi la gara ha già due note.
let ora = 7500, callbacks;
const output = { canPlay: () => true, durationMs: q => (disponibili.get(q.phraseId)?.duration || 1) * 1000,
  play: (u, cb) => { callbacks = cb; return { stop() {} }; } };
const makeEngine = phrases => createCommentaryEngine({ phrases, clock: () => ora, output,
  config: { naturalEditorial: true, autoPump: false, minGapMs: 0, analystGapMs: 0 } });
const terza = selected.storiche.find(p => !p.storia.giocatore && p.family !== trova(precedente).family
  && schedaStoricaAmmessa(p, quiete, [], ora));
assert.ok(terza);
const noteProva = [trova(precedente), attivo, terza];
const estranea = selected.storiche.find(p => p.relevance === 1 && !p.storia.squadreIncontro);
assert.ok(estranea);
assert.equal(schedaStoricaAmmessa(estranea, quiete, [], ora), false, 'Una curiosità su una sola squadra è fuori contesto');
const engine = makeEngine(noteProva), proponeAlMotore = creaProposteStoriche(noteProva);
function ascolta(ctx) {
  engine.setContext(ctx);
  const e = proponeAlMotore(ctx, ora);
  if (!e) return null;
  engine.push(e); const letta = engine.pump();
  if (letta) callbacks.onEnd();
  return letta;
}
const primaNota = ascolta(quiete)?.phraseId;
assert.ok([precedente, terza.id].includes(primaNota));
ora += 16000; assert.equal(ascolta(quiete), null);
const secondo = { ...quiete, period: 2, playedSeconds: 115 };
ora += 20000; assert.equal(ascolta(secondo), null);
ora += 50000; assert.equal(ascolta(secondo)?.phraseId, personale);
ora += 80000; assert.equal(ascolta(secondo), null, 'una lunga pausa reale sullo stesso secondo di gioco');
ora += 80000; assert.equal(ascolta({ ...secondo, playedSeconds: 175 })?.phraseId,
  primaNota === precedente ? terza.id : precedente, 'Altro precedente dopo una nuova azione');
assert.equal(engine.getMemory().stats.analyst, 3);
engine.dispose();

// In un tempo giocato la seconda voce ha un solo intervallo per un precedente.
// Se il punteggio è in bilico vicino alla sirena, resta sulla vasca anche se
// quell’intervallo sarebbe ancora disponibile.
for (const finaleCombattuto of [false,true]) {
  const fatto='pass.directReturnToSender';
  const replica={id:'risposta-ritorno',event:'pass',text:'È tornata a chi ha passato.',speaker:'analyst',
    requiredFacts:['pass.receptionConfirmed',fatto],editorialKind:'analysis',editorialReason:'replica-breve-sul-possesso'};
  const prova=createCommentaryEngine({phrases:[...noteProva,replica],clock:()=>ora,output,
    config:{naturalEditorial:true,historyFrequency:'normale',autoPump:false,minGapMs:0,analystGapMs:0}});
  const propone=creaProposteStoriche(noteProva),ctx={...quiete,clock:finaleCombattuto?28:140,score:[1,1]};
  prova.setContext(ctx);
  prova.push({id:'ricezione-regolare',type:'pass',context:ctx,facts:['pass.receptionConfirmed','pass.sameSequenceIdentity',fatto]});prova.pump();
  ora+=2000;prova.push(propone(ctx,ora));
  const prima=prova.pump();
  assert.equal(prima?.eventType??null,finaleCombattuto?null:EVENTO_STORICO);
  if(prima)callbacks.onEnd();
  ora+=80000;
  const dopo={...ctx,clock:40,playedSeconds:ctx.playedSeconds+90};prova.setContext(dopo);
  prova.push(propone(dopo,ora));
  if(!finaleCombattuto)assert.equal(prova.pump(),null,'il tempo aveva già un precedente');
  else assert.equal(prova.pump()?.eventType,EVENTO_STORICO,'la proposta scartata non consuma il precedente');
  prova.dispose();
}

// Catalogo esteso distribuito su paesi, club e stagioni. Nessuna anagrafica si
// aggancia per nome, num. di calotta o coincidenza di paese fra club e nazionale.
const schedaCampione = schedeStoriche.schede.find(s => s.id === precedente);
const serie = [
  { ambito: 'nazionale', codici: ['ITA', 'HUN', 'GRE', 'CRO'] },
  { ambito: 'club', codici: ['PRO', club.find(c => c !== 'PRO')] },
  { ambito: 'leggenda', codici: ['PR07', 'RN09'] },
].flatMap(({ ambito, codici }) => Array.from({ length: 96 }, (_, i) => ({
  ...schedaCampione, id: ambito + i, squadre: codici.length === 4 && i % 4 >= 2 ? codici.slice(2) : codici.slice(0, 2),
  ambito, data: '2006-12-10', episodio: null,
})));
serie.push({ ...serie.at(-1), id: 'successivo', squadre: ['PR07'], data: '2007-09-10' });
const packEsteso = (...codici) => pack({ teams: codici.map(squadra), schedeStoriche: { schede: serie },
  audioStorico: { clips: serie.map(s => ({ ...disponibili.get(precedente), id: s.id, phraseId: s.id, text: s.testo })) } });
const itH = packEsteso('ITA', 'HUN'), recco = packEsteso('PR07', 'RN09'), moderno = packEsteso('PRO', club.find(c => c !== 'PRO'));
assert.equal(itH.manifest.clips.length, 48); assert.equal(recco.manifest.clips.length, 96); assert.equal(moderno.manifest.clips.length, 96);
assert.deepEqual(packEsteso('PRO', 'PR07').manifest.clips, []); assert.ok(!recco.storiche.some(p => p.id === 'successivo'));
for (const [frequenza, tetto] of [['discreta', 4], ['normale', 8], ['vivace', 12]]) {
  const ascoltate = [];
  for (let secondi = 10; secondi <= 720; secondi += 5) {
    const contesto = { ...quiete, playedSeconds: secondi, period: Math.ceil(secondi / 180) };
    const pool = itH.storiche.filter(p => schedaStoricaAmmessa(p, contesto, ascoltate, secondi * 1000, frequenza));
    pool.sort((a, b) => preferenzaStorica(b, contesto, ascoltate) - preferenzaStorica(a, contesto, ascoltate));
    if (pool.length) {
      const p = pool[0];
      ascoltate.push({ eventType: EVENTO_STORICO, phraseId: p.id, family: p.family, storia: p.storia, period: contesto.period, playedSeconds: secondi, time: secondi * 1000 });
    }
  }
  assert.equal(ascoltate.length, tetto); assert.equal(new Set(ascoltate.map(h => h.phraseId)).size, tetto);
  assert.ok(ascoltate.every(h => ['ITA','HUN'].every(c => h.storia.squadre.includes(c))), 'Ogni storia appartiene alla coppia in gara');
}

// Una partita molto parlata espelle anche la prima scheda dal registro degli
// ultimi 256 interventi. Il limite di gara e gli episodi restano indipendenti.
const commento = { id: 'fischio_prova', event: 'ordinary_foul', speaker: 'play_by_play', text: 'Fischio.', mode: 'allow' };
const lunga = createCommentaryEngine({ phrases: [...itH.storiche, commento], clock: () => ora, output,
  config: { naturalEditorial: true, autoPump: false, historyFrequency: 'discreta', minGapMs: 0, analystGapMs: 0,
    phraseCooldownMs: 0, familyCooldownMs: 0, maxPerMinute: 100 } });
let progresso = 10, idTest = 0, idGara = 'test-gara-lunga';
const inDiretta = (schede = itH.storiche) => {
  const contesto = { ...quiete, matchId: idGara, playedSeconds: progresso };
  lunga.setContext(contesto);
  const evento = creaProposteStoriche(schede)(contesto, ora);
  lunga.push({ ...evento, id: 'test-gara-storico-' + ++idTest });
  const battuta = lunga.pump();
  if (battuta) callbacks.onEnd();
  return battuta;
};
lunga.reset(idGara);
const primaLunga = inDiretta([itH.storiche[0]]);
assert.equal(primaLunga?.phraseId, itH.storiche[0].id);
for (let i = 0; i < 260; i++) {
  ora += 2000;
  lunga.push({ id: 'prova-fischio-' + i, type: 'ordinary_foul', time: ora, context: { ...quiete, matchId: idGara } });
  assert.equal(lunga.pump()?.phraseId, commento.id, 'intervento di gioco ' + i);
  callbacks.onEnd();
}
assert.equal(lunga.getMemory().history.length, 256);
assert.ok(lunga.getMemory().history.every(h => h.eventType !== EVENTO_STORICO));
progresso += 100;
assert.equal(inDiretta([itH.storiche[0]]), null, 'episodio già raccontato prima dei 260 fischi');
for (let i = 0; i < 3; i++) {
  ora += 100000; progresso += 100;
  assert.ok(inDiretta());
}
ora += 100000; progresso += 100;
assert.equal(inDiretta(), null, 'quattro note effettive, compresa quella uscita dal registro generale');
assert.equal(lunga.getMemory().stats.analyst, 3, 'il registro generale ricorda soltanto le tre ultime');
idGara = 'test-gara-successiva'; lunga.reset(idGara); progresso = 10; ora += 10000;
assert.equal(inDiretta([itH.storiche[0]])?.phraseId, itH.storiche[0].id, 'nuova gara, nuovo conteggio');
lunga.dispose();

// Fra due club italiani la competizione giocata dà precedenza al campionato
// o all’Europa. In amichevole entrambi i precedenti restano pertinenti.
const esempioClub = moderno.storiche[0], inCasa = { ...attesa, teams: [squadra('PRO', 0), squadra(club.find(c => c !== 'PRO'), 1)] };
const esempioA1 = { ...esempioClub, storia: { ...esempioClub.storia, competizione: 'a1' } };
const esempioEuropa = { ...esempioClub, storia: { ...esempioClub.storia, competizione: 'champions' } };
for (const [torneo, scelta, altra] of [['a1', esempioA1, esempioEuropa], ['champions', esempioEuropa, esempioA1]]) {
  const gara = { ...inCasa, competition: torneo };
  assert.ok(preferenzaStorica(scelta, gara, []) > preferenzaStorica(altra, gara, []));
}
assert.equal(preferenzaStorica(esempioA1, inCasa, []), preferenzaStorica(esempioEuropa, inCasa, []));

// Un secondo avvio con le stesse squadre può aprire su un'altra storia; la
// rotazione attraversa anche l’avversario successivo e un ricaricamento dell'app.
const cache = new Map(), storage = { getItem: k => cache.get(k), setItem: (k, v) => cache.set(k, v) };
let memoria = memoriaEpisodi(storage);
const primaVoce = (voci, ctx) => [...voci].filter(p => schedaStoricaAmmessa(p, ctx, [], 7000))
  .sort((a, b) => preferenzaStorica(b, ctx, [], memoria.recenti) - preferenzaStorica(a, ctx, [], memoria.recenti))[0];
const esordi = [];
for (let gara = 0; gara < 4; gara++) {
  const scelta = primaVoce([trova(precedente), ...itH.storiche], quiete);
  esordi.push(scelta.family); memoria.ascoltata(scelta); memoria = memoriaEpisodi(storage);
}
assert.equal(esordi[0], trova(precedente).family); assert.equal(new Set(esordi).size, esordi.length);
const controCroazia = { ...attesa, teams: avversarie };
const precedentiPertinenti = pack({ teams: avversarie }).storiche;
const esordioConAltra = primaVoce(precedentiPertinenti, controCroazia);
assert.ok(esordioConAltra && !esordi.includes(esordioConAltra.family));
assert.ok(esordioConAltra.storia.squadre.every(c => c === 'CRO' || c === 'ITA'));

// Esercita la regia con le pause e le precedenze della partita. Registriamo
// anche le richieste di accorciare l'MP3, che il solo conteggio delle frasi non rileva.
const notaDiretta = trova(precedente);
const frasiDiProva = [
  commento,
  ...[['pass', 'Scarica a destra.'], ['shot', 'Tira!'], ['save', 'Parato!'],
    ['goal', 'Gol!'], ['penalty_awarded', 'È rigore!']].map(([event, text]) => ({
    event, text, id: 'diretta_' + event, speaker: 'play_by_play', mode: 'allow',
  })),
];
function provaVoceInDiretta(note = [notaDiretta]) {
  let tempo = 10000;
  const voci = [];
  const motore = createCommentaryEngine({
    phrases: [...frasiDiProva, ...note], clock: () => tempo, config: { ...REGIA, ...FREQUENZE.normale, autoPump: false },
    output: {
      canPlay: () => true,
      durationMs: u => (disponibili.get(u.phraseId)?.duration || 2) * 1000,
      play(u, cb) {
        const voce = { id: u.phraseId, richieste: [], fine: cb.onEnd };
        voci.push(voce);
        return { stop: () => voce.richieste.push('stop'), finishAtBoundary: modo => voce.richieste.push(modo) };
      },
    },
  });
  const propone = creaProposteStoriche(note);
  motore.setContext(quiete);
  return {
    motore, voci, avanza(ms) { tempo += ms; },
    proponi: (ctx = quiete) => assert.ok(motore.push(propone(ctx, tempo))),
    azione(type, ctx = quiete) {
      motore.setContext(ctx);
      assert.ok(motore.push({ type, id: type + tempo, time: tempo, context: ctx,
        facts: type === 'pass' ? ['pass.receptionConfirmed'] : [] }), type);
    },
  };
}

const tiroInVolo = snapshot({ ball: { state: 'flight', kind: 'shot' } });
const portiereUngherese = corpo(teams[1], teams[1].rosa.find(p => p.ruolo === 0), 11);
const presaAvversaria = snapshot({ game: { ...game, possTeam: teams[1] }, ball: { state: 'held', holder: portiereUngherese } });
const flusso = provaVoceInDiretta();
flusso.azione('ordinary_foul');
assert.equal(flusso.motore.pump()?.phraseId, commento.id);
flusso.avanza(400); flusso.proponi();
flusso.avanza(150); flusso.azione('pass');
assert.equal(flusso.motore.pump(), null);
assert.deepEqual(flusso.voci[0].richieste, [], 'La proposta aspetta la battuta già in voce');
flusso.avanza(1450); flusso.voci[0].fine();
flusso.avanza(FREQUENZE.normale.analystGapMs);
assert.equal(flusso.motore.pump()?.phraseId, notaDiretta.id, 'La prima nota resta disponibile dopo la ricezione');
for (const [type, ctx] of [['pass', quiete], ['shot', tiroInVolo], ['save', presaAvversaria]]) {
  flusso.avanza(300); flusso.azione(type, ctx);
  assert.equal(flusso.motore.pump(), null);
  assert.ok(flusso.voci[1].richieste.every(modo => modo === 'fine'), type + ' deve lasciare la nota fino in fondo');
}
flusso.avanza(disponibili.get(precedente).duration * 1000 - 900);
assert.equal(flusso.motore.getDebug().active?.phraseId, notaDiretta.id);
assert.deepEqual(flusso.voci.map(voce => voce.id), [commento.id, notaDiretta.id]);
flusso.voci[1].fine(); flusso.motore.dispose();

for (const [type, modo] of [['goal', 'gol'], ['penalty_awarded', 'azione']]) {
  const gara = provaVoceInDiretta();
  gara.proponi(); assert.equal(gara.motore.pump()?.phraseId, notaDiretta.id);
  gara.avanza(600); gara.azione(type);
  assert.deepEqual(gara.voci[0].richieste, [modo], type + ' deve ottenere il microfono');
  gara.voci[0].fine(); assert.equal(gara.motore.pump()?.phraseId, 'diretta_' + type);
  gara.voci[1].fine(); gara.motore.dispose();
}

const finestraChiusa = provaVoceInDiretta();
finestraChiusa.azione('ordinary_foul');
assert.equal(finestraChiusa.motore.pump()?.phraseId, commento.id);
finestraChiusa.avanza(300); finestraChiusa.proponi();
finestraChiusa.motore.setContext(tiroInVolo);
finestraChiusa.voci[0].fine(); finestraChiusa.avanza(FREQUENZE.normale.analystGapMs);
assert.equal(finestraChiusa.motore.pump(), null, 'Nessuna storia parte quando il tiro è già in volo');
finestraChiusa.motore.setContext(quiete);
assert.equal(finestraChiusa.motore.pump(), null, 'Serve una nuova proposta per una finestra successiva');
finestraChiusa.motore.dispose();

// Una ricezione ordinaria compete con il secondo racconto nel medesimo giro di regia.
// La soglia richiede entrambi gli orologi e il portatore pertinente al momento della lettura.
for (const [ms, secondiGiocati, cambiaPortatore, attesaInVoce] of [
  [44999, 48, false, 'diretta_pass'],
  [45000, 47, false, 'diretta_pass'],
  [45000, 48, true, 'diretta_pass'],
  [45000, 48, false, personale],
]) {
  const gara = provaVoceInDiretta([notaDiretta, attivo]);
  gara.motore.setContext(altraRicezione);
  gara.proponi(altraRicezione);
  assert.equal(gara.motore.pump()?.phraseId, precedente);
  const durata = disponibili.get(precedente).duration * 1000;
  gara.avanza(durata);
  gara.voci[0].fine();
  gara.avanza(ms - durata);
  const ctx = { ...quiete, playedSeconds: quiete.playedSeconds + secondiGiocati };
  gara.motore.setContext(ctx);
  gara.proponi(ctx);
  gara.azione('pass', cambiaPortatore ? { ...ctx, ball: altraRicezione.ball } : ctx);
  gara.motore.pump();
  assert.deepEqual(gara.voci.map(v => v.id), [precedente, attesaInVoce],
    `Seconda nota a ${ms} ms reali, ${secondiGiocati} secondi giocati, cambio portatore ${cambiaPortatore}`);
  gara.voci[1].fine();
  gara.motore.dispose();
}

const chiamata = { id: 'test_rigore', event: 'penalty_awarded', speaker: 'play_by_play', text: 'Rigore!', mode: 'allow' };
const arbitro = makeEngine([...selected.storiche, chiamata]);
arbitro.setContext(quiete); arbitro.push({ ...evento, time: ora });
arbitro.push({ id: 'rigore', type: 'penalty_awarded', time: ora, context: quiete });
assert.equal(arbitro.pump()?.phraseId, chiamata.id); callbacks.onEnd();
arbitro.setContext(snapshot({ game: { ...game, penalty: {} } }));
assert.equal(arbitro.pump(), null);
arbitro.dispose();
console.log(`PASS ${disponibili.size} fatti documentati e MP3 verificati; ITA–HUN ${selected.storiche.length} pertinenti con tutti i convocabili, selezione condizionata da frequenza e tempo giocato.`);
