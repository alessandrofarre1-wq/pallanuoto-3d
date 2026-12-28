import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import { lettureProfili, profiloGiocatore } from '../src/telecronaca/profili-giocatori.js';

const dati = async nome => JSON.parse(await readFile(new URL('../src/telecronaca/dati/' + nome + '.json', import.meta.url)));
const [gare, nomi, nomiInterpretati, intro, schedeStoriche, audioStorico] = await Promise.all(
  ['precedenti-documentati', 'nomi-audio-v121', 'nomi-interpretati', 'audio-pregara', 'schede-storiche', 'audio-storico'].map(dati));
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } });
let browser;
try {
  const { tutti, rosa, squadra } = await server.ssrLoadModule('/src/dati/rose.js');
  const suffissi = intro.clips.filter(c => c.phase === 'profiloPrecedenti');
  for (const variant of ['gol-2-2', 'gol-2-3', 'gol-2-4', 'gol-2-5', 'gol-2-6', 'gol-2', 'gol-3', 'gol-4', 'gol-5', 'parate-2']) {
    const clip = suffissi.find(c => c.variant === variant);
    assert.ok(clip && clip.duration > 0 && clip.voice === 'Algieba');
    assert.equal((await readFile(new URL('../public/' + clip.url, import.meta.url))).length, clip.bytes);
  }
  const codici = [...new Set(gare.flatMap(g => [g.casa, g.ospite]))];
  const teams = codici.map(codice => ({ codice, name: squadra(codice)?.nome || codice, rosa: tutti(codice) }));
  const catalogo = catalogoPartita({ teams, nomi, nomiInterpretati });
  const incisi = new Map(catalogo.manifest.clips.map(c => [c.id, c]));
  const voci = new Map();
  for (const p of catalogo.phrases) {
    if (p.kind === 'player_name' && p.event === 'pass' && (!p.delivery || p.delivery === 'ricezione' && !voci.has(p.subject.id))) {
      voci.set(p.subject.id, incisi.get(p.clipId));
    }
  }
  const al = '2026-12-29', garaPerId = new Map(gare.map(g => [g.id, g]));
  const persone = new Set(), conNome = new Set(), marcatori = new Set(), portieri = new Set();
  for (const t of teams) for (const giocatore of t.rosa) {
    for (const gruppo of profiloGiocatore({ squadra: t.codice, giocatore, al })) {
      persone.add(giocatore.id);
      if (!voci.has(gruppo.identity)) continue;
      conNome.add(giocatore.id);
      for (const c of gruppo.contributi) {
        if (c.gare < 2) continue;
        (c.campo === 'gol' ? marcatori : portieri).add(giocatore.id);
        assert.equal(new Set(c.referti.map(r => r.id)).size, c.gare);
        let totale = 0;
        for (const r of c.referti) {
          const g = garaPerId.get(r.id);
          assert.deepEqual([g.casa, g.ospite].sort(), [t.codice, gruppo.avversaria].sort());
          assert.equal(g.stagione, gruppo.stagione);
          assert.equal(g.competizione, gruppo.competizione);
          assert.equal(g.rigoriCasa, undefined);
          assert.ok(g.fonti.length);
          const tabella = c.campo === 'gol' ? g.marcatori : g.portieri;
          totale += tabella.find(p => p.id === giocatore.id && p.squadra === t.codice)[c.campo];
        }
        assert.equal(c.totale, totale);
      }
    }
  }
  const conTotale = new Set([...marcatori, ...portieri]);
  const idStorie = new Set(audioStorico.clips.map(c => c.id));
  const conStoria = new Set(schedeStoriche.schede.filter(s => s.giocatore && idStorie.has(s.id)).map(s => s.giocatore.split(':')[1]));
  console.log(gare.length, 'referti;', persone.size, 'persone identificate;', conNome.size, 'con dati e nome inciso;',
    conTotale.size, 'con dati nominativi aggregabili (' + marcatori.size + ' marcatori, ' + portieri.size + ' portieri);',
    conStoria.size, 'identità con scheda registrata nell’archivio storico complessivo, incluse rose del passato.');
  assert.ok(conNome.size >= 507 && marcatori.size >= 99 && portieri.size >= 7);

  const coppie = new Set(gare.map(g => [g.casa, g.ospite].sort().join(':')));
  const prendi = (phase, variant, campi = {}) => intro.clips.find(c => c.phase === phase && c.variant === variant
    && Object.entries(campi).every(([k, v]) => c[k] === v));
  for (const [tipo, rosaPer] of [['rosa completa', tutti], ['convocazione automatica', rosa]]) {
    let fatti = 0;
    const personeConAudio = new Set();
    for (const coppia of coppie) {
      const teams = coppia.split(':').map(codice => ({ codice, rosa: rosaPer(codice) }));
      for (const lettura of lettureProfili({ teams, al, nomi: voci, prendi, giaRaccontati: new Set() })) {
        fatti++;
        const id = lettura.fatto.identity.split(':')[1];
        assert.ok(conTotale.has(id));
        personeConAudio.add(id);
      }
    }
    console.log(tipo + ':', fatti, 'statistiche multigara interamente pronunciabili per', personeConAudio.size, 'persone.');
  }

  const guerrato = tutti('BRE').find(p => p.nome === 'Guerrato');
  const cerca = f => profiloGiocatore({ squadra: 'BRE', giocatore: guerrato, avversaria: 'PRO', competizione: 'a1', al, ...f });
  const totali = cerca({}).flatMap(g => g.contributi.filter(c => c.gare >= 2).map(c => [g.stagione, c.gare, c.totale]));
  assert.deepEqual(totali, [['2025–26', 3, 6], ['2024–25', 3, 5]]);
  assert.deepEqual(cerca({ competizione: 'mondiali' }), []);
  assert.deepEqual(cerca({ squadra: 'ITA' }), []);
  assert.deepEqual(cerca({ al: '2024-01-01' }), []);
  const lodi = tutti('BRE').find(p => p.nome === 'Lodi');
  assert.ok(cerca({ giocatore: lodi, avversaria: 'DEA' }).length);
  assert.deepEqual(cerca({ giocatore: { ...lodi, nomeIntero: 'Giocatore diverso', nomeCompleto: 'Giocatore diverso' }, avversaria: 'DEA' }), []);

  const coppia = (a, b) => [a, b].map(codice => ({ codice, name: squadra(codice)?.nome || codice, rosa: rosa(codice) }));
  const estrai = piano => piano.cues.find(c => c.id === 'profilo-scontri-diretti');
  const archivio = { clips: intro.clips, nomi: voci };
  function cercaPiano(codici, competizione, accetta) {
    const teams = coppia(...codici);
    for (let variante = 0; variante < 120; variante++) {
      const match = { teams, al, variante, competizione };
      const piano = creaScalettaPregara(match, archivio), cue = estrai(piano);
      if (cue && accetta(cue.fatto)) return { match, piano, cue };
    }
    assert.fail('Lettura non incontrata per ' + codici.join('–'));
  }
  const inAttacco = cercaPiano(['BRE', 'PRO'], 'a1', f => f.identity === 'BRE:' + guerrato.id && f.totale === 6);
  const inPorta = cercaPiano(['HUN', 'ESP'], 'mondiali', f => f.campo === 'parate' && f.totale === 19);
  for (const { match, cue } of [inAttacco, inPorta]) {
    const f = cue.fatto;
    assert.equal(cue.parti.at(-1).value, f.totale);
    assert.ok(cue.parti.includes(voci.get(f.identity)), 'Il nome di chi ha giocato passa sul canale della diretta.');
    assert.ok(f.fonte.every(url => url.startsWith('https://')));
    assert.equal(estrai(creaScalettaPregara(match, { ...archivio, nomi: new Map() })), undefined);
    assert.equal(estrai(creaScalettaPregara(match, { ...archivio, clips: intro.clips.filter(c => c.phase !== 'profiloPrecedenti') })), undefined);
    const righe = f.referti.map(id => garaPerId.get(id)).sort((a, b) => a.data.localeCompare(b.data));
    const primaDellaSeconda = profiloGiocatore({ squadra: f.squadra, avversaria: f.avversaria,
      stagione: f.stagione, competizione: f.competizione, giocatore: tutti(f.squadra).find(p => f.identity.endsWith(':' + p.id)),
      al: righe[1].data });
    assert.ok(primaDellaSeconda.every(g => g.contributi.every(c => c.gare < 2)), 'Nessun anticipo del referto di oggi.');
  }
  const breve = cercaPiano(['BRE', 'DEA'], 'a1', f => f.gare === 2 && f.totale >= 2 && f.totale <= 6);
  assert.equal(breve.cue.parti.at(-1).variant, 'gol-2-' + breve.cue.fatto.totale);

  await server.listen();
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(), ricevuti = new Set();
  page.on('response', r => { if (r.ok()) ricevuti.add(r.url()); });
  await page.route('**/banco-profili', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Prepartita</title>' }));
  await page.goto(new URL('/banco-profili', server.resolvedUrls.local[0]).href);
  const { piano, cue } = inPorta;
  const esito = await page.evaluate(async ({ piano, id }) => {
    const [{ creaVociPregara }, { createCommentaryAudio }, { momentoPregara }] = await Promise.all([
      import('/src/telecronaca/voci-pregara.js'), import('/src/telecronaca/audio.js'), import('/src/pregara-tempi.js')]);
    const ctx = new AudioContext();
    await ctx.resume();
    const analisi = ctx.createAnalyser();
    analisi.connect(ctx.destination);
    const campione = new Float32Array(analisi.fftSize), picchi = {}, clipFinite = [], ascoltate = [];
    let corrente, regia;
    const audio = createCommentaryAudio({ getContext: () => ctx, getOutput: () => analisi, rotatingCache: true,
      onDebug(e) {
        if (regia?.getDebug().attiva !== id) return;
        if (e.type === 'play-start') { corrente = e.clipId; picchi[corrente] = 0; }
        if (e.type === 'play-end' && e.reason === 'ended') { clipFinite.push(e.clipId); corrente = null; }
      } });
    regia = creaVociPregara({ piano, audio, onCue: c => ascoltate.push(c.id) });
    try {
      await audio.prepare();
      await regia.pronto;
      const inizio = ctx.currentTime;
      while (ctx.currentTime - inizio < 62) {
        regia.aggiorna(momentoPregara(ctx.currentTime - inizio));
        if (corrente) {
          analisi.getFloatTimeDomainData(campione);
          for (const valore of campione) picchi[corrente] = Math.max(picchi[corrente], Math.abs(valore));
        }
        if (clipFinite.length && !regia.getDebug().attiva) break;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      return { ascoltate, clipFinite, picchi };
    } finally { regia.chiudi(); audio.dispose(); await ctx.close(); }
  }, { piano, id: cue.id });
  assert.ok(esito.ascoltate.includes('incontro') && esito.ascoltate.includes(cue.id), JSON.stringify(esito));
  assert.deepEqual(esito.clipFinite, cue.parti.map(c => c.id));
  for (const parte of cue.parti) {
    assert.ok(esito.picchi[parte.id] > .005, parte.text);
    assert.ok([...ricevuti].some(url => url.endsWith(parte.url.slice(1))), parte.url);
  }
  console.log('Nel prepartita:', cue.parti.map(c => c.text).join(' '), '· picchi PCM', esito.picchi);
} finally { await browser?.close(); await server.close(); }
