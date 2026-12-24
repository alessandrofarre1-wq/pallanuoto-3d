// v1.17, spunti C e D di Ale.
// C: «I cambi di tipo di difesa inseriamoli nella sezione tattica e al massimo lasciamo un tasto che compare per tornare a zona M o un
// rientro (che viene scelto nella sezione tattica) se il difensore di boa è in difficoltà (quindi quando la boa riesce a passare
// davanti). Stessa cosa per l'attacco: lascia solo la possibilità di chiamare schemi».
// D: «tra un tempo e l'altro creiamo un menu di pausa che ti fa vedere le statistiche della partita e che ti può permettere di fare dei
// cambi e cambiare la tattica. Lo stesso menu lo puoi far vedere quando chiami il time-out».
// 1. In parità la striscia in alto mostra solo il piano in uso (niente scelte di attacco o difesa); i tasti non cambiano la tattica.
// 2. Il tasto di emergenza compare solo quando il centroboa passa davanti al marcatore, per la difesa scelta (zona a M o rientro);
//    toccato cambia la difesa fino al cambio di possesso, poi si torna alla difesa scelta.
// 3. Nella scheda Tattica si sceglie la difesa di emergenza; cambiare attacco non la perde.
// 4. A fine tempo e nei time-out (anche del computer) si apre il menu con statistiche, Cambi e Tattica; Riprendi fa ripartire il gioco.
//    Nelle partite del computer da solo il menu non si apre.
// Uso: node tests/tattica-campo-v117.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOTO = (process.argv.find(a => a.startsWith('--foto=')) || '').slice(7);
if (FOTO) fs.mkdirSync(FOTO, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'warn', server: { host: '127.0.0.1', port: 4457, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
try {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: FOTO ? 2 : 1, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage(); const errori = []; pg.on('pageerror', e => errori.push(e.message));
  await pg.addInitScript(() => {
    let a = 41; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
    window.__salta = n => { const R = window.__pallanuoto.renderer, d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
    window.__vai = n => { window.__salta(n - 1); now += 1000 / 60; window.__raf(now); };
  });
  await pg.goto(`http://127.0.0.1:4457/`);
  await pg.waitForFunction(() => window.__pallanuoto?.modelloPronto && window.__raf, null, { timeout: 60000, polling: 100 });
  await pg.evaluate(async () => {
    const [E, R, S, U, M] = await Promise.all(['emergenza-boa', 'regole', 'stato', 'hud', 'menu'].map(m => import('/src/' + m + '.js')));
    window.__t = { E, R, S, U, M };
    window.__pallanuoto.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(240);
  });
  const foto = async nome => { if (!FOTO) return; await pg.evaluate(() => window.__vai(1)); await pg.screenshot({ path: path.join(FOTO, nome + '.png'), timeout: 120000 }); };

  // 1. striscia della tattica e tasti in parità
  const striscia = await pg.evaluate(() => {
    const { R, S, U } = window.__t, G = S.game, [a, b] = S.teams, r = {};
    const ferma = () => { for (const q of S.allPlayers) Object.assign(q, { tackleCD: 9, colpi: [], act: null }); S.fight.active = false; };
    G.state = 'play'; R.giveBall(a.players[4]); ferma(); U.updateHUD();
    r.att = document.getElementById('tac').textContent; r.chipAtt = document.querySelectorAll('#tac [data-i]').length;
    const prima = JSON.stringify([a.schema, a.atkPlay, a.defPlay, a.cross]);
    R.callPlay(1); R.callPlay(2); r.attaccoUguale = JSON.stringify([a.schema, a.atkPlay, a.defPlay, a.cross]) === prima;
    R.giveBall(b.players[4]); ferma(); U.updateHUD();
    r.dif = document.getElementById('tac').textContent; r.chipDif = document.querySelectorAll('#tac [data-i]').length;
    const difesa = a.defPlay; for (let i = 0; i < 4; i++) R.callPlay(i); r.difesaUguale = a.defPlay === difesa; r.difesa = difesa;
    return r;
  });
  prova(/^ATT: .+›$/.test(striscia.att) && striscia.chipAtt === 0, `in attacco solo il piano in uso, senza scelte («${striscia.att}»)`);
  prova(/^DIF: Pressing ›$/.test(striscia.dif) && striscia.chipDif === 0, `in difesa solo la difesa in uso, senza scelte («${striscia.dif}»)`);
  prova(striscia.attaccoUguale && striscia.difesaUguale, 'i tasti degli schemi non cambiano attacco né difesa scelti nella scheda Tattica');

  // 2. tasto di emergenza sul centroboa (difesa di Ale, palla al computer)
  const emergenza = await pg.evaluate(() => {
    const { E, R, S, U } = window.__t, G = S.game, [a, b] = S.teams, F = S.fight, r = {};
    const boa = b.players[1], dif = a.players[6], portatore = b.players[4];
    const scena = (difesa, duello, emergenzaScelta = 3) => {
      // ogni caso è una difesa nuova (cambio di possesso): il tasto del caso prima non resta acceso per i suoi 1,2 s
      G.state = 'play'; G.time += 1; R.giveBall(a.players[3]); R.giveBall(portatore); a.defPlay = difesa; a.difesaBase = null; a.emergenza = emergenzaScelta; boa.girata = null; boa.turnedUntil = 0;
      Object.assign(F, { active: true, boa, def: dif, ricevibile: true, stato: 'dietro', apertura: 1 }, duello);
    };
    const per = s => { const t0 = G.time; while (G.time - t0 < s - 1e-9) { G.time += 1 / 60; E.aggiornaEmergenza(a); } return E.emergenzaOfferta(a); };
    const vista = () => { U.updateHUD(); const el = document.getElementById('emergenzaBoa'); return el.hidden ? null : el.querySelector('b').textContent; };
    // pressing: il marcatore che gioca davanti è stato superato e il centro è servibile
    scena(2, {}); r.subito = per(0.2); r.dopo = per(0.2); r.vista = vista();
    // il marcatore è ancora davanti (anticipo): niente tasto
    scena(2, { stato: 'anticipo', ricevibile: false }); r.anticipo = per(1);
    // a uomo il marcatore gioca dietro per scelta: il tasto arriva solo con la palla al centroboa
    scena(0, {}); r.uomoSenzaPalla = per(1); R.giveBall(boa); F.active = true; r.uomoConPalla = per(0.5);
    // già a zona a M: niente tasto
    scena(3, {}); r.giaM = per(1);
    // il pericolo finisce: il tasto resta un po' (1,2 s) e poi sparisce
    scena(2, {}); per(0.5); Object.assign(F, { stato: 'anticipo', ricevibile: false }); r.calmoBreve = per(0.6); r.calmoLungo = per(0.8);
    // tocco del tasto: zona a M fino al cambio di possesso, poi la difesa scelta
    scena(2, {}); per(0.5); vista();
    document.getElementById('emergenzaBoa').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    r.dopoTocco = { defPlay: a.defPlay, base: a.difesaBase, tasto: vista(), striscia: document.getElementById('tac').textContent };
    R.giveBall(a.players[3]); r.dopoPossesso = { defPlay: a.defPlay, base: a.difesaBase };
    // rientro scelto nella scheda Tattica, preso con il primo tasto (Q, croce su)
    scena(2, {}, 1); per(0.5); r.rientroVista = vista(); R.callPlay(0); r.rientro = { defPlay: a.defPlay, base: a.difesaBase };
    R.giveBall(a.players[3]); r.rientroFine = a.defPlay;
    // partita del computer da sola: niente tasto
    scena(2, {}); G.autoplay = true; r.autoplay = per(1); G.autoplay = false;
    F.active = false; a.defPlay = 2; a.difesaBase = null; a.emergenza = 3;
    return r;
  });
  prova(emergenza.subito === null && emergenza.dopo === 3 && emergenza.vista === 'Zona M', `il tasto compare dopo 0,3 s di centroboa davanti, con la zona a M (${emergenza.subito}, ${emergenza.dopo}, «${emergenza.vista}»)`);
  prova(emergenza.anticipo === null, 'con il marcatore ancora davanti al centroboa il tasto non compare');
  prova(emergenza.uomoSenzaPalla === null && emergenza.uomoConPalla === 3, 'a uomo il tasto arriva solo con la palla al centroboa');
  prova(emergenza.giaM === null, 'già in zona a M il tasto non compare');
  prova(emergenza.calmoBreve === 3 && emergenza.calmoLungo === null, 'finito il pericolo il tasto resta 1,2 s e poi sparisce');
  prova(emergenza.dopoTocco.defPlay === 3 && emergenza.dopoTocco.base === 2 && emergenza.dopoTocco.tasto === null && /emergenza/.test(emergenza.dopoTocco.striscia),
    `toccato: zona a M per questa difesa, tasto sparito («${emergenza.dopoTocco.striscia}»)`);
  prova(emergenza.dopoPossesso.defPlay === 2 && emergenza.dopoPossesso.base === null, 'al cambio di possesso si torna al pressing scelto');
  prova(emergenza.rientroVista === 'Rientro' && emergenza.rientro.defPlay === 1 && emergenza.rientroFine === 2, 'con il rientro scelto il tasto (o Q) porta alla zona che aiuta sul centro, poi si torna alla difesa scelta');
  prova(emergenza.autoplay === null, 'nelle partite del computer da solo il tasto non compare');
  if (FOTO) {
    await pg.evaluate(() => { const { E, R, S } = window.__t, G = S.game, [a, b] = S.teams, F = S.fight;
      G.state = 'play'; R.giveBall(b.players[4]); a.defPlay = 2; Object.assign(F, { active: true, boa: b.players[1], def: a.players[6], ricevibile: true, stato: 'dietro' });
      for (let i = 0; i < 30; i++) { G.time += 1 / 60; E.aggiornaEmergenza(a); } });
    await pg.evaluate(() => { window.__vai(1); window.__t.U.updateHUD(); });
    await pg.screenshot({ path: path.join(FOTO, 'v117-tasto-emergenza.png'), timeout: 120000 });
    await pg.evaluate(() => { window.__t.S.fight.active = false; });
  }

  // 3. scheda Tattica: difesa di emergenza
  await pg.evaluate(() => window.__t.M.togglePause());
  await pg.locator('#vPausa [data-va="tattiche"]').click();
  const domanda = async q => pg.locator(`#tattichePausa [data-scheda-tattica="${q}"]`).click();      // v1.81: una domanda alla volta
  await domanda('centroboa');
  await pg.locator('#tattichePausa [data-tattica="emergenza"][data-schema="1"]').click();
  const scheda1 = await pg.evaluate(() => { const a = window.__t.S.teams[0]; return { e: a.emergenza, s: a.schema.emergenza, scelta: document.querySelector('#tattichePausa [data-tattica="emergenza"].on')?.dataset.schema }; });
  // v1.75: scelta la zona compaiono le quattro zone del manuale; la scelta resta nella strategia
  const zone = async () => pg.evaluate(() => { const a = window.__t.S.teams[0]; return `${document.querySelectorAll('#tattichePausa .tp-zone [data-tattica="zona"]').length}|${a.defPlay}|${a.zonaScelta}|${a.schema.zona}|${document.querySelector('#tattichePausa [data-tattica="zona"].on')?.dataset.schema}`; });
  const difesaPrima = await pg.evaluate(() => window.__t.S.teams[0].defPlay);
  await domanda('difesa');
  await pg.locator('#tattichePausa [data-tattica="difesa"][data-schema="1"]').click(); const zoneAuto = await zone();
  await pg.locator('#tattichePausa [data-tattica="zona"][data-schema="4"]').click(); const zone4 = await zone();
  await pg.locator('#tattichePausa [data-tattica="zona"][data-schema="0"]').click();
  await pg.locator(`#tattichePausa [data-tattica="difesa"][data-schema="${difesaPrima}"]`).click();
  prova(zoneAuto === '5|1|0|0|0' && zone4 === '5|1|4|4|4', `scelta la zona si decide anche quale: la sceglie il gioco oppure 1, 2, 3 e 4 (${zoneAuto}, ${zone4})`);
  await domanda('attacco');
  await pg.locator('#tattichePausa [data-tattica="attacco"][data-schema="2"]').click();
  const scheda2 = await pg.evaluate(() => { const a = window.__t.S.teams[0]; return { e: a.emergenza, s: a.schema.emergenza, id: a.schema.id }; });
  prova(scheda1.e === 1 && scheda1.s === 1 && scheda1.scelta === '1', 'nella scheda Tattica si sceglie il rientro come difesa di emergenza');
  prova(scheda2.id === 'incrocio' && scheda2.e === 1 && scheda2.s === 1, 'cambiando attacco la difesa di emergenza scelta resta');
  await domanda('centroboa');
  await pg.locator('#tattichePausa [data-tattica="emergenza"][data-schema="3"]').click();
  await pg.locator('#riprendiTattiche').click();

  // 4. menu tra i tempi
  const fineTempo = await pg.evaluate(() => {
    const { R, S } = window.__t, G = S.game, [a] = S.teams;
    G.state = 'play'; G.period = 1; G.clock = 0.05; R.giveBall(a.players[4]);
    let n = 0; while (G.state !== 'paused' && n < 60 * 8) { window.__salta(1); n++; }
    return { stato: G.state, prima: G.prevState, periodo: G.period, secondi: +(n / 60).toFixed(2), vista: document.getElementById('menu').dataset.vista,
      titolo: document.getElementById('intervalloTitolo').textContent, tabella: document.getElementById('intervalloStat').textContent,
      riprendi: document.getElementById('riprendiIntervallo').textContent };
  });
  prova(fineTempo.stato === 'paused' && fineTempo.prima === 'countdown' && fineTempo.periodo === 2 && fineTempo.vista === 'intervallo',
    `a fine tempo si apre da solo il menu, prima del conto alla rovescia (${fineTempo.secondi} s dopo la sirena)`);
  prova(/FINE 1° TEMPO/.test(fineTempo.titolo) && /Tiri · in porta.*Parate.*Superiorità · gol.*Rigori · gol.*Espulsioni.*Palle rubate.*Time-out rimasti.*Marcatori/s.test(fineTempo.tabella),
    'il menu mostra le statistiche della partita');
  prova(/Inizia il 2° tempo/.test(fineTempo.riprendi), `Riprendi dice cosa succede («${fineTempo.riprendi.trim()}»)`);
  await foto('v117-fine-tempo');
  await pg.locator('#vIntervallo [data-va="panchina"]').click();
  const panchina = await pg.evaluate(() => document.getElementById('menu').dataset.vista + '|' + document.querySelectorAll('#panchinaBox .pc-g').length);
  await pg.locator('#vPanchina [data-indietro]').click();
  await pg.locator('#vIntervallo [data-va="tattiche"]').click();
  const tattica = await pg.evaluate(() => document.getElementById('menu').dataset.vista + '|' + document.querySelectorAll('#tattichePausa [data-scheda-tattica]').length);
  await pg.locator('#vTattiche [data-indietro]').click();
  const tornato = await pg.evaluate(() => document.getElementById('menu').dataset.vista);
  prova(panchina.startsWith('panchina|') && +panchina.split('|')[1] >= 14 && tattica === 'tattiche|3' && tornato === 'intervallo', `dal menu si fanno i cambi e si cambia la tattica, e si torna al menu (${panchina}, ${tattica}, ${tornato})`);
  await pg.locator('#riprendiIntervallo').click();
  const ripresa = await pg.evaluate(() => { const G = window.__t.S.game, s = G.state; window.__salta(200); return { s, dopo: G.state }; });
  prova(ripresa.s === 'countdown' && ripresa.dopo === 'play', `Riprendi: conto alla rovescia e poi si gioca (${ripresa.s} → ${ripresa.dopo})`);

  // 5. time-out di Ale e del computer; partite del computer da solo
  const timeout = await pg.evaluate(() => {
    const { R, S } = window.__t, G = S.game, [a, b] = S.teams, r = {};
    const chiama = t => { G.state = 'play'; G.after = null; G.penalty = null; t.timeouts = 2; R.giveBall(t.players[4]); G.possTeam = t; const fatto = R.timeout(t);
      let n = 0; while (G.state !== 'paused' && n < 60 * 4) { window.__salta(1); n++; }
      return { fatto, stato: G.state, prima: G.prevState, secondi: +(n / 60).toFixed(2), titolo: document.getElementById('intervalloTitolo').textContent }; };
    r.ale = chiama(a); document.getElementById('riprendiIntervallo').click(); window.__salta(150); r.aleDopo = { stato: G.state, palla: !!S.ball.holder };
    r.cpu = chiama(b); document.getElementById('riprendiIntervallo').click(); window.__salta(150);
    G.autoplay = true; for (const t of S.teams) t.human = false; r.solo = chiama(b); G.autoplay = false; a.human = true;
    return r;
  });
  prova(timeout.ale.fatto && timeout.ale.stato === 'paused' && timeout.ale.prima === 'stop' && /TIME-OUT ITA/.test(timeout.ale.titolo),
    `al time-out di Ale il menu si apre ${timeout.ale.secondi} s dopo il fischio`);
  prova(timeout.aleDopo.stato === 'play' && timeout.aleDopo.palla, 'Riprendi: il time-out finisce con la palla al portiere');
  prova(timeout.cpu.fatto && timeout.cpu.stato === 'paused' && /TIME-OUT HUN/.test(timeout.cpu.titolo), 'il menu si apre anche al time-out del computer');
  prova(timeout.solo.fatto && timeout.solo.stato !== 'paused', 'nelle partite del computer da solo il menu non si apre');

  // 6. dalla pausa: Statistiche
  await pg.evaluate(() => { const { S, M } = window.__t; S.game.state = 'play'; M.togglePause(); });
  await pg.locator('#vaiStatistiche').click();
  const pausa = await pg.evaluate(() => ({ vista: document.getElementById('menu').dataset.vista, titolo: document.getElementById('intervalloTitolo').textContent, altro: document.getElementById('intervalloAltro').hidden }));
  prova(pausa.vista === 'intervallo' && /° TEMPO ·/.test(pausa.titolo) && pausa.altro, `dalla pausa «Statistiche» apre lo stesso menu («${pausa.titolo.slice(0, 22)}»)`);
  await pg.locator('#riprendiIntervallo').click();
  prova(errori.length === 0, `nessun errore JavaScript${errori.length ? ': ' + errori.join(' | ') : ''}`);
  await ctx.close();
} finally { await browser.close(); await server.close(); }
assert.ok(ok, 'tattica in campo e menu tra i tempi');
console.log('PASS v1.17: tattica solo nella scheda, tasto di emergenza sulla boa, menu tra i tempi e al time-out');
