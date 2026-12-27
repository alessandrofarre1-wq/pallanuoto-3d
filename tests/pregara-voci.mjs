// Dati reali del calendario e playback di clip locali sul canale della diretta.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { DURATA_PREGARA, momentoPregara } from '../src/pregara.js';
import { creaVociPregara } from '../src/telecronaca/voci-pregara.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
const manifest = JSON.parse(await readFile(new URL('../src/telecronaca/dati/audio-pregara.json', import.meta.url)));
const atleta = { id: 'mio', nome: 'Test', nomeIntero: 'Marco Test', carriera: true, ovr: 75 };
const teams = [{ codice: 'PRO', name: 'Pro Recco', rosa: [atleta], players: [{ scheda: atleta }] }, { codice: 'BRE', name: 'Brescia', rosa: [] }];
const gara = (id, casa, ospite, turno, golCasa = null, golOspite = null) => ({ id, casa, ospite, turno, golCasa, golOspite });
const oggi = gara('a3', 'BRE', 'PRO', 5);
const campionato = { tipo: 'a1', partite: [gara('a1', 'BRE', 'PRO', 1, 5, 6), gara('a2', 'PRO', 'SAV', 4, 11, 3), oggi] };
campionato.partite.push(gara('a4', 'PRO', 'SAV', 6));
const coppa = { tipo: 'champions', partite: [{ ...gara('c1', 'FTC', 'PRO', 3, 10, 10), rigoriCasa: 5, rigoriOspite: 4 },
  gara('c2', 'PRO', 'FTC', 9, 20, 2)] };
const carriera = { club: 'PRO', anno: 2027, stagione: 2, storico: [{ anno: 2026, stagione: 1, club: 'SAV' }], atleta, competizioni: { a1: campionato, champions: coppa } };
const dati = { teams, carriera, partita: oggi, competizione: 'a1', al: '2027-01-01', valutazioni: [81, 75], settimana: (_, p) => p.turno };
const identita = 'PRO:mio', indiscrezione = { stato: 'indiscrezione', data: '2026-12-29', scadenza: '2027-02-01',
  da: 'PRO', a: 'BRE', identity: identita, fonti: ['https://esempio.test/mercato'] };
const prima = JSON.stringify(dati);
const piano = creaScalettaPregara({ ...dati, rumors: [indiscrezione] }, manifest);
assert.equal(JSON.stringify(dati), prima);
const saluti = [0, 1, 2, 3].map(variante => {
  const cue = creaScalettaPregara({ ...dati, variante }, manifest).cues.find(c => c.id === 'cinque');
  assert.equal(momentoPregara(cue.da).fase, 'cinque');
  assert.equal(momentoPregara(cue.da + cue.durata).fase, 'cinque');
  return cue.parti[0].id;
});
assert.deepEqual([...new Set(saluti)], ['pregara_cinque_standard_01', 'pregara_cinque_standard_04']);
assert.ok(piano.cues.every(c => momentoPregara(c.da)?.fase === c.scena && c.entro <= DURATA_PREGARA));
// Primo download lento: la seconda voce già in cache aspetta il benvenuto.
// Nessuno stacco di camera può fermare una frase o invertire l'apertura.
const [saluto, risposta, nomiClub] = piano.cues.slice(0, 3);
assert.notEqual(saluto.speaker, risposta.speaker);
assert.equal(nomiClub.parti.length, 1);
assert.deepEqual(nomiClub.parti[0].teamCodes, ['PRO', 'BRE']);
const nazionali = creaScalettaPregara({ teams: [{ short: 'ITA' }, { short: 'HUN' }] }, manifest);
assert.deepEqual(nazionali.cues.find(c => c.id === 'ingresso').parti[0].teamCodes, ['ITA', 'HUN']);
const senzaCoppia = creaScalettaPregara({ teams: [{ short: 'ITA' }, { short: 'ESP' }] }, manifest);
const nomi = senzaCoppia.cues.find(c => c.id === 'ingresso').parti;
assert.deepEqual(nomi.map(c => c.teamCode), ['ITA', 'ESP']);
assert.equal(nomi[0].voice, nomi[1].voice);
// La classifica è quella prima della contesa. Lo scarto si legge solamente
// se le due righe si riferiscono a squadre che hanno già giocato.
const classifica = [{ codice: 'PRO', posizione: 1, punti: 10, giocate: 4 }, { codice: 'BRE', posizione: 3, punti: 9, giocate: 4 }];
for (const [punti, variante] of [[10, 'pari'], [9, 'unPunto'], [5, 'primato']]) {
  const righe = [classifica[0], { ...classifica[1], punti }];
  const info = { ...dati, classifica: righe };
  const letto = creaScalettaPregara(info, manifest).cues.find(c => c.id === 'classifica');
  assert.deepEqual(letto.parti.map(c => c.variant), [variante]);
  assert.equal(letto.scena, 'rientro');
  assert.deepEqual(letto.fatto.righe, righe);
  assert.deepEqual(creaScalettaPregara(info).fatti.find(f => f.tipo === 'classifica').righe, righe);
}
for (const righe of [[{ ...classifica[0], giocate: 0 }, classifica[1]], classifica.slice().reverse(), null]) {
  assert.ok(!creaScalettaPregara({ ...dati, classifica: righe }, manifest).fatti.some(f => f.tipo === 'classifica'));
}
const apertura = [], riscalda = [];
let ora = 0, pronto = false, termina, stop = 0;
const regia = creaVociPregara({
  piano, clock: () => ora * 1000, onCue: c => apertura.push(c.id),
  audio: {
    canPlay: p => p === saluto.parti[0] && !pronto ? 'clip-not-ready' : true,
    preparaClip: async () => {}, warm: async p => riscalda.push(p.id),
    play: (_, { onEnd }) => { termina = () => onEnd({ reason: 'ended' }); },
    stop: () => { stop++; },
  },
});
const avanza = secondi => { ora = secondi; regia.aggiorna(momentoPregara(ora)); };
avanza(1.1); assert.deepEqual(apertura, []); assert.deepEqual(riscalda, [saluto.parti[0].id]);
pronto = true; avanza(2.4); avanza(6); assert.deepEqual(apertura, ['saluto']);
ora = 2.4 + saluto.durata; termina(); avanza(ora + .25);
assert.deepEqual(apertura, ['saluto', 'risposta']);
ora += risposta.durata; termina(); avanza(ora + .25);
assert.deepEqual(apertura, ['saluto', 'risposta', 'ingresso']); assert.equal(stop, 0);
regia.chiudi(); avanza(26); assert.equal(stop, 1);
assert.deepEqual(apertura, ['saluto', 'risposta', 'ingresso']);
const trova = tipo => piano.fatti.find(f => f.tipo === tipo);
assert.equal(trova('pronostico').favorita, 'PRO');
assert.equal(trova('giocatore').identity, identita);
assert.equal(trova('trasferimento').da, 'SAV');
assert.ok(trova('indiscrezione').testo.startsWith('Indiscrezione'));
assert.equal(piano.fatti.some(f => f.id === 'c2'), false);
assert.deepEqual(piano.fatti.find(f => f.id === 'c1').reti, [4, 5]);
assert.equal(piano.fatti.find(f => f.id === 'c1').esito, 'sconfitta');
const recente = piano.cues.find(c => c.id === 'risultato');
assert.equal(recente.fatto.id, 'a2');
assert.equal(recente.parti[0].variant, 'altro');
assert.deepEqual(recente.parti.slice(1).map(p => [p.voice, p.value]), [['Orus', 11], ['Orus', 3]]);
assert.deepEqual([recente.fatto.golCasa, recente.fatto.golOspite], [11, 3]);
assert.deepEqual(piano.cues.find(c => c.id === 'incrocio').parti.map(c => c.variant), ['stretto']);
assert.deepEqual(creaScalettaPregara(dati).cartelli, piano.cartelli);
assert.equal(trova('calendario').id, 'a4');
const ritorno = creaScalettaPregara({ ...dati, carriera: { ...carriera, storico: [] } }, manifest);
const serie = ritorno.cues.find(c => c.id === 'altraCompetizione');
assert.equal(serie.fatto.id, 'c1');
assert.equal(serie.parti[0].variant, 'rigori');
assert.deepEqual(serie.parti.slice(1).map(c => [c.voice, c.value]), [['Orus', 5], ['Orus', 4]]);
assert.deepEqual([serie.fatto.golCasa, serie.fatto.golOspite, serie.fatto.rigoriCasa, serie.fatto.rigoriOspite], [10, 10, 5, 4]);
assert.equal(creaScalettaPregara({ ...dati, valutazioni: [76, 75] }).fatti.find(f => f.tipo === 'pronostico').favorita, null);
assert.ok(!creaScalettaPregara({ teams }).fatti.some(f => f.tipo === 'risultato'));
for (const cambi of [{ stato: 'confermato' }, { fonti: [] }, { identity: 'PRO:altro' }, { data: '2028-01-01' }, { scadenza: '2026-12-30' }]) {
  const x = creaScalettaPregara({ ...dati, rumors: [{ ...indiscrezione, ...cambi }] });
  assert.ok(!x.fatti.some(f => f.tipo === 'indiscrezione'));
}
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  await server.listen();
  const { tutti } = await server.ssrLoadModule('/src/dati/rose.js');
  const reali = manifest.clips.filter(c => c.variant === 'notiziaConfermata');
  assert.ok(reali.length);
  for (const notizia of reali) {
    const atleta = tutti(notizia.teamCode).find(g => notizia.subjectIds.includes(notizia.teamCode + ':' + g.id));
    assert.ok(atleta);
    const ospiti = { codice: 'FTC', rosa: [], players: [] };
    const club = { codice: notizia.teamCode, rosa: [atleta], players: [] };
    const notiziaCon = extra => creaScalettaPregara({ teams: [club, ospiti], al: '2026-10-01', ...extra }, manifest).cues.some(c => c.parti.includes(notizia));
    assert.ok(notiziaCon({}));
    const muto = creaScalettaPregara({ teams: [club, ospiti], al: '2026-10-01' });
    assert.ok(muto.fatti.some(f => f.tipo === 'trasferimento'));
    assert.equal(muto.cues.length, 0);
    assert.ok(!notiziaCon({ stagione: '2027-28' }));
    assert.ok(!notiziaCon({ al: '2027-07-01' }));
    assert.ok(!notiziaCon({ teams: [{ ...club, rosa: [] }, ospiti] }));
  }
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'telecronaca-demo.html');
  const esito = await page.evaluate(async ({ piano }) => {
    const [{ createCommentaryAudio }, { creaVociPregara }] = await Promise.all([
      import('/src/telecronaca/audio.js'), import('/src/telecronaca/voci-pregara.js'),
    ]);
    const ctx = new AudioContext(); await ctx.resume();
    const duck = [], emesse = [], chiamate = [];
    const audio = createCommentaryAudio({ getContext: () => ctx, manifest: { clips: [] }, rotatingCache: true, volume: .55,
      duck: value => duck.push(value), onDebug: e => { if (e.type === 'play-start') emesse.push(e.clipId); } });
    await audio.prepare();
    const voci = creaVociPregara({ piano, audio, onCue: c => chiamate.push(c.id) });
    await voci.pronto;
    const t = (fase, secondi) => voci.aggiorna({ fase, secondi });
    t('tribuna', 0); t('tribuna', .1);
    const attiva = audio.getMetrics();
    voci.pausa(); const pausa = audio.getMetrics();
    t('ingresso', 6.01); voci.chiudi(); t('linea', 58.2);
    const fine = audio.getMetrics(), primaDelReferto = emesse.length, duckIniziale = [...duck];
    const cue = piano.cues.find(c => c.id === 'risultato');
    const referto = creaVociPregara({ piano: { cues: [cue] }, audio });
    await referto.pronto;
    referto.aggiorna({ fase: 'acqua', secondi: 19 });
    const limiteAudio = ctx.currentTime + cue.durata + 5, bloccato = performance.now() + 45000;
    while (referto.getDebug().attiva && ctx.currentTime < limiteAudio && performance.now() < bloccato) await new Promise(resolve => setTimeout(resolve, 20));
    const completa = !referto.getDebug().attiva;
    referto.chiudi(); audio.dispose();
    const offline = createCommentaryAudio({ getContext: () => ctx, manifest: { clips: [] },
      rotatingCache: true, fetcher: () => { throw Error('offline'); } });
    await offline.prepare();
    const daDisco = await offline.preparaClip(cue.parti[0]), richiesteOffline = offline.getMetrics().downloads;
    offline.dispose(); await ctx.close();
    return { chiamate, emesse: emesse.slice(0, primaDelReferto), duck: duckIniziale, attiva, pausa, fine,
      completa, daDisco, richiesteOffline, tabellino: emesse.slice(primaDelReferto) };
  }, { piano });
  assert.equal(esito.daDisco, true); assert.equal(esito.richiesteOffline, 0);
  assert.equal(esito.completa, true, 'Referto incompleto: ' + JSON.stringify(esito.tabellino));
  assert.deepEqual(esito.tabellino, recente.parti.map(p => p.id));
  assert.deepEqual(esito.chiamate, ['saluto', 'risposta']);
  assert.equal(esito.attiva.activeSources, 1); assert.equal(esito.attiva.volume, .55);
  assert.equal(esito.pausa.activeSources, 0); assert.equal(esito.fine.activeSources, 0);
  assert.deepEqual(esito.duck, [true, false, true, false]);
  assert.ok(esito.fine.peakReservedDecodedBytes <= 24 * 1024 * 1024);
  console.log('Pregara: referti, rigori, carriera, mercato e due ingressi MP3 sul canale condiviso verificati.', esito.emesse);
} finally { await browser?.close(); await server.close(); }
