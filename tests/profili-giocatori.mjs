import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import { profiloGiocatore } from '../src/telecronaca/profili-giocatori.js';

const dati = async nome => JSON.parse(await readFile(new URL('../src/telecronaca/dati/' + nome + '.json', import.meta.url)));
const [gare, nomi, nomiInterpretati, intro, schedeStoriche, audioStorico] = await Promise.all(
  ['precedenti-documentati', 'nomi-audio-v121', 'nomi-interpretati', 'audio-pregara', 'schede-storiche', 'audio-storico'].map(dati));
const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } });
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
  // Il cartello prima della gara usa gli stessi aggregati verificati. La
  // colonna sonora non ricompone una frase con stagione, cognome e cifra.
  for (const [a,b,tipo] of [['PRO','BRE','a1'],['HUN','ESP','mondiali']]) {
    const teams = coppia(a,b);
    const piano = creaScalettaPregara({teams,al,competizione:tipo},intro);
    const tabella = piano.cartelli.find(c => c.fatto.tipo === 'marcatori')?.fatto;
    assert.ok(tabella?.diretto && tabella.fonte.length);
    for (const r of tabella.righe) {
      const t = teams.find(t => t.codice === r.codice), altro = teams.find(altra => altra !== t);
      const giocatore = t.rosa.find(g => (g.nomeIntero || g.nome) === r.nome);
      assert.ok(giocatore);
      const profili = profiloGiocatore({squadra:t.codice,giocatore,avversaria:altro.codice,competizione:tipo,al});
      const stagione = profili.find(p => tabella.torneo.endsWith(p.stagione));
      assert.equal(r.gol,stagione.contributi.find(c => c.campo === 'gol').totale);
    }
    assert.ok(piano.cues.every(c => c.parti.every(p => !['profiloPrecedenti','punteggio','edizione'].includes(p.phase))));
  }
} finally { await server.close(); }
