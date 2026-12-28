// v1.11: cariche più lunghe, finta nella carica del computer e stili di finta di Ale.
// Ale: «lo puoi anche far fintare nel mentre che gestisce la direzione della palla»; «attualmente il giocatore che prende la palla in
// mano per tirare non finta»; «chi finta in modo lento e con movimenti larghi e da sinistra verso destra con il braccio teso o chi fa
// movimenti veloci e stretti con il braccio piegato, chi mischia i due movimenti, chi utilizza dei movimenti portando la palla dietro la
// testa e poi avanti (quasi bloccando la palla prima del tiro per far "saltare il portiere"), chi finta solo di polso con il braccio teso».
// 1. Cariche (CARICHE): passaggio del computer e del giocatore 0,15 s da dritti e 0,25 s dal nuoto; TIRO toccato: il tempo sul tasto
//    conta, il braccio parte dopo almeno 0,04 s.
// 2. Finta nella carica (FINTA_CARICA): il computer libero che decide di tirare finta e tira a metà del ritorno del braccio, senza una
//    nuova decisione; con la palla dietro la testa la palla resta quasi ferma, il portiere salta (disegno) e il tiro parte mentre ricade.
// 3. Stili: tutti e nove nelle rose; la larga va da sinistra a destra a braccio teso, la raffica quasi sempre a braccio piegato, la mista
//    alterna larga a braccio teso e stretta a braccio piegato, quella di solo polso tiene il braccio fermo e gira il polso.
// Uso: node tests/finte-carica-v111.mjs [--no-build]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', preview: { port: 4401, host: '127.0.0.1', strictPort: true } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
  // caso del gioco ripetibile; window.__rndFisso lo fissa per una sola decisione (la quota della finta nella carica, il portiere)
  let a = 47; const seme = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.__rnd = () => window.__rndFisso ?? seme();
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer, d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(420); });

// scena: chi attacca a 6,5 m dalla porta, di fronte, compagni e avversari lontani e fermi, nessun contrasto
const prepara = (squadra, umano, stile) => pg.evaluate(({ squadra, umano, stile }) => {
  const H = window.__pallanuoto, g = H.game, t = H.teams[squadra], d = H.teams[1 - squadra];
  H.replay?.interrompiReplay?.();
  g.autoplay = !umano; H.teams[0].human = umano; H.teams[1].human = false;
  Object.assign(g, { state: 'play', after: null, penalty: null, shot: 20 }); H.fight.active = false;
  for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, uscendo: false, charging: false, chargeT: 0, stunUntil: 0, tackleCD: 99, colpi: [], cut: null,
    pressatoUntil: 0, freeThrow: false, oriz: 0, fakeCount: 0, ultimoLatoFinta: 0, fintaLatoGesto: 0, fintaLatoVoluto: 0, fintaLato: null, fintaPronto: 0,
    fakedUntil: 0, saltoFinta: -9, fintaParata: undefined, qte: null, qteDopo: g.time + 99 });
  const gx = 12.5 * t.dir, p = t.players[4];
  for (const q of d.players) if (!q.isGK) { q.x = -gx * 0.5; q.z = (q.i - 3) * 2.5; q.vx = q.vz = 0; q.stunUntil = g.time + 99; }
  const gk = d.players[0]; gk.x = gx - t.dir * 0.7; gk.z = 0; gk.vx = gk.vz = 0;
  for (const q of t.players) if (!q.isGK && q !== p) { q.x = gx - t.dir * 9; q.z = (q.i - 3) * 2.2; q.vx = q.vz = 0; }
  p.x = gx - t.dir * 6.5; p.z = 0.8; p.vx = p.vz = 0; p.fx = t.dir; p.fz = 0; p.mano = 'D';
  p.scheda = { ...p.scheda, finta: stile || undefined };
  H.regole.giveBall(p); if (umano) H.__setCtrl(p);
  Object.assign(H.ball, { kind: null, shooter: null, afterShot: false, inRete: false, vx: 0, vy: 0, vz: 0 });
  window.__salta(2);
}, { squadra, umano, stile });

// 1. CARICHE
await prepara(1, false, null);
const cariche = await pg.evaluate(() => {
  const H = window.__pallanuoto, t = H.teams[1], p = t.players[4], m = t.players[3], out = {};
  // v1.84: a un compagno alle spalle va il passaggio rovesciato (0,18 s, tests/gesti-acqua-v184.mjs): qui si misura quello normale, di fianco.
  m.x = p.x; m.z = p.z - 3;
  p.oriz = 0; H.prova.aiPass(p, m); out.dritto = p.act?.kind === 'pass' ? p.act.wind : null; p.act = null;
  p.oriz = 1; H.prova.aiPass(p, m); out.nuoto = p.act?.kind === 'pass' ? p.act.wind : null; p.act = null; p.oriz = 0;
  return out;
});
prova(Math.abs(cariche.dritto - 0.15) < 1e-6 && Math.abs(cariche.nuoto - 0.25) < 1e-6,
  `computer: passaggio da dritto ${cariche.dritto?.toFixed(3)} s (prima 0,08), dal nuoto ${cariche.nuoto?.toFixed(3)} s (prima 0,18)`);
await prepara(0, true, null);
const passaUmano = await pg.evaluate(() => {
  const H = window.__pallanuoto, p = H.teams[0].players[4];
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' })); window.__salta(2);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }));
  for (let i = 0; i < 4 && !p.act; i++) window.__salta(1);
  return p.act ? { kind: p.act.kind, wind: p.act.wind } : null;
});
prova(passaUmano?.kind === 'pass' && Math.abs(passaUmano.wind - 0.15) < 1e-6, `giocatore: passaggio da dritto ${passaUmano?.wind?.toFixed(3)} s (prima 0,05)`);
const tocchi = [];
for (const frame of [1, 3, 9]) {
  await prepara(0, true, null);
  tocchi.push(await pg.evaluate(frame => {
    const H = window.__pallanuoto, g = H.game, p = H.teams[0].players[4];
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' })); window.__salta(1); const t0 = g.time - 1 / 60;
    window.__salta(frame - 1); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyK' }));
    let a = null; for (let i = 0; i < 4 && !a; i++) { window.__salta(1); if (p.act && p.act.kind !== 'fake') a = p.act; }
    return a ? { kind: a.kind, wind: +a.wind.toFixed(3), tenuto: +(g.time - a.t - t0).toFixed(3) } : null;
  }, frame));
}
// v2.26 (Ale: «il movimento dovrebbe almeno portare il pallone dietro la testa»): 0,30 s in tutto e almeno 0,24 dal rilascio (prima 0,15 e 0,04)
prova(tocchi.every(x => x?.kind === 'polso' && x.wind >= 0.24 - 1e-6 && x.wind <= 0.30 + 1e-6 && x.tenuto + x.wind >= 0.30 - 1 / 60 - 1e-6 && (x.tenuto + x.wind <= 0.30 + 2 / 60 + 1e-6 || Math.abs(x.wind - 0.24) < 1e-6)),
  `giocatore: TIRO toccato, il tempo sul tasto conta nella carica (${tocchi.map(x => x && `tenuto ${x.tenuto} s + carica ${x.wind} s`).join('; ')})`);

// 2. FINTA NELLA CARICA del computer
const combo = async stile => {
  await prepara(1, false, stile);
  return pg.evaluate(() => {
    const H = window.__pallanuoto, g = H.game, t = H.teams[1], p = t.players[4], gk = H.teams[0].players[0];
    p.motivoTiro = 'pazienza';
    window.__rndFisso = 0.01; H.prova.aiShoot(p, 0.8, false); const a = p.act;
    const out = { finta: a?.kind === 'fake', combo: !!a?.combo, ferma: a?.ferma ?? 0, piegato: a?.piegato };
    if (!out.finta) { window.__rndFisso = undefined; return out; }
    const t0 = g.time, testa0 = gk.giuntiVista?.head?.[1] ?? 0; let picco = null, tiro = null, rilascio = null, testaMax = testa0, decisioni = 0, girata = 0, fx = p.fx, fz = p.fz;
    for (let i = 0; i < 150 && !rilascio; i++) {
      // v1.62: abboccare è una probabilità decisa al culmine dell'accenno. Qui si guarda cosa succede quando il portiere abbocca, quindi
      // si fissa anche quella decisione: prima dipendeva dall'ordine delle estrazioni e bastava una modifica alla difesa per cambiarla.
      if (i > 0) window.__rndFisso = !a.done && g.time - t0 > a.wind * 0.8 ? 0.01 : undefined;
      window.__salta(1);
      if (i === 0) window.__rndFisso = undefined;
      if (!picco && a.done) picco = g.time - t0;
      if (p.act && p.act !== a && !tiro) tiro = { kind: p.act.kind, t: g.time - t0, wind: p.act.wind };
      if (p.act === null && !tiro) decisioni++;
      if (H.ball.state === 'flight' && H.ball.shooter === p) rilascio = { t: g.time - t0, kind: H.ball.kind };
      // il limite del giro (GIRO_TIRO) vale finché la palla è in mano: dopo il rilascio il corpo riparte libero (v1.06)
      if (H.ball.holder === p) girata = Math.max(girata, Math.abs(Math.atan2(fx * p.fz - fz * p.fx, fx * p.fx + fz * p.fz)) * 60); fx = p.fx; fz = p.fz;
      if (gk.giuntiVista && p.act === a) testaMax = Math.max(testaMax, gk.giuntiVista.head[1]);      // solo nella finta: poi sale per il tiro
    }
    return { ...out, picco, tiro, rilascio, decisioni, girata: +girata.toFixed(2), salto: gk.saltoFinta > -9 ? +(gk.saltoFinta - t0).toFixed(3) : null,
      parata: gk.fintaParata ?? null, su: +((testaMax - testa0) * 1.1).toFixed(3), fintePrima: a.wind + a.frusta };
  });
};
const dietro = await combo('dietro');
prova(dietro.finta && dietro.combo && dietro.rilascio?.kind === 'shot' && dietro.decisioni === 0,
  `computer libero (stile dietro la testa): finta e tiro in un solo gesto, senza nuove decisioni (tiro partito a ${dietro.tiro?.t?.toFixed(2)} s, palla via a ${dietro.rilascio?.t?.toFixed(2)} s)`);
prova(Math.abs(dietro.ferma - 0.14) < 1e-6 && dietro.tiro?.t >= dietro.fintePrima + dietro.ferma - 1e-6,
  `dietro la testa: palla quasi ferma ${dietro.ferma} s a fine accenno prima del ritorno (accenno a ${dietro.fintePrima.toFixed(2)} s, tiro a ${dietro.tiro?.t?.toFixed(2)} s)`);
prova(dietro.salto !== null && dietro.parata === 0.4 && dietro.rilascio && dietro.rilascio.t - dietro.salto < 0.9 && dietro.su > 0.12,
  `dietro la testa: il portiere salta (testa ${dietro.su} m più in alto) e il tiro parte mentre ricade (${(dietro.rilascio?.t - dietro.salto).toFixed(2)} s dopo il salto, finestra 0,9 s)`);
prova(dietro.girata <= 6.05, `finta nella carica: il corpo gira al massimo come nel tiro (${dietro.girata} rad/s, limite 6)`);
const raffica = await combo('raffica');
prova(raffica.finta && raffica.combo && raffica.rilascio && raffica.tiro?.kind === 'polso',
  `stile a raffica: finta e tiro di polso, il suo seguito (${raffica.tiro?.kind}, palla via a ${raffica.rilascio?.t?.toFixed(2)} s)`);
// finta nella carica solo con tempo e spazio: un difensore a 1,2 m la toglie (FINTA_CARICA.spazio 1,5 m: più vicino prova a rubare)
await prepara(1, false, 'dietro');
const marcato = await pg.evaluate(() => {
  const H = window.__pallanuoto, t = H.teams[1], p = t.players[4], d = H.teams[0].players[3];
  d.x = p.x + t.dir * 0.96; d.z = p.z + 0.72; p.motivoTiro = 'pazienza';
  window.__rndFisso = 0.01; H.prova.aiShoot(p, 0.8, false); window.__rndFisso = undefined;
  return p.act?.kind ?? null;
});
prova(marcato !== 'fake', `con un difensore a 1,2 m il computer tira senza fintare (${marcato})`);
// v1.11: il tiro di fine azione (ultimi 4,5 s del possesso), il più frequente dal perimetro, finta nella carica se restano almeno 3 s,
// anche con il difensore a braccio teso (1,8 m); a meno di 2,5 s (sirena) tira subito. Decide aiCarrier, come in partita.
const fineAzione = async (secondi, distanza) => {
  await prepara(1, false, 'dietro');
  return pg.evaluate(({ secondi, distanza }) => {
    const H = window.__pallanuoto, g = H.game, t = H.teams[1], p = t.players[4], d = H.teams[0].players[3];
    d.x = p.x + t.dir * distanza * 0.8; d.z = p.z + distanza * 0.6; d.vx = d.vz = 0;
    g.shot = secondi; H.ball.holdTime = 0.2;
    window.__rndFisso = 0.01; window.__salta(1); window.__rndFisso = undefined;
    const a = p.act, out = { kind: a?.kind ?? null, combo: !!a?.combo, rilascio: null, orologio: null };
    for (let i = 0; i < 120 && !out.rilascio; i++) {
      window.__salta(1);
      if (H.ball.state === 'flight' && H.ball.shooter === p) { out.rilascio = H.ball.kind; out.orologio = +g.shot.toFixed(2); }
    }
    return out;
  }, { secondi, distanza });
};
const fine = await fineAzione(4.2, 1.8);
prova(fine.kind === 'fake' && fine.combo && fine.rilascio === 'shot' && fine.orologio > 0,
  `fine azione con 4,2 s e il difensore a 1,8 m: finta nella carica e tiro (${fine.kind}${fine.combo ? ', nella carica' : ''}, palla via con ${fine.orologio} s sul cronometro)`);
const sirena = await fineAzione(2.2, 1.8);
prova(sirena.kind && sirena.kind !== 'fake' && sirena.rilascio === 'shot', `fine azione con 2,2 s (sirena): tiro senza finta (${sirena.kind})`);

// Il tiratore legge il muro durante il ritorno. Il solo input controllato,
// oltre alle posizioni, è l'esito del tentativo difensivo di abboccare.
async function serieControMuro(esito) {
  await prepara(1, false, 'raffica');
  return pg.evaluate(esito => {
    const H = window.__pallanuoto, p = H.teams[1].players[4], muro = H.teams[0].players[3], g = H.game;
    const posiziona = () => {
      muro.x = p.x + 2.2 * p.team.dir; muro.z = p.z; muro.vx = muro.vz = 0;
    };
    posiziona();
    Object.assign(muro, { biteUntil: 0, stunUntil: 0, tackleCD: 99 });
    Object.assign(g, { shot: 16, clock: 60, period: 1 });
    p.fakeUntil = 0; p.motivoTiro = 'pazienza';
    window.__rndFisso = 0.01;
    H.prova.aiShoot(p, 0.8, false);
    window.__rndFisso = esito === 'abbocca' ? 0.01 : 0.99;
    const gesti = [];
    let precedente = null;
    for (let i = 0; i < 250; i++) {
      if (p.act && p.act !== precedente) {
        gesti.push(p.act.stileFinta || p.act.kind); precedente = p.act;
        if (p.act.kind !== 'fake') break;
      }
      posiziona();
      if (esito === 'manca tempo' && p.fakeCount > 0) g.shot = 2.4;
      window.__salta(1);
    }
    window.__rndFisso = undefined;
    return gesti;
  }, esito);
}
const tripla = await serieControMuro('tiene');
prova(tripla.length === 4 && tripla[0] === 'raffica' && tripla[1] === 'larga' && ['shot','polso'].includes(tripla[3]),
  `contro un muro ancora in posizione il computer cambia gesto e tira dopo tre finte (${tripla.join(' → ')})`);
for (const esito of ['abbocca', 'manca tempo']) {
  const singola = await serieControMuro(esito);
  prova(singola.length === 2 && singola[0] === 'raffica' && singola[1] === 'polso', `${esito}: conclusione dopo la prima finta (${singola.join(' → ')})`);
}

// 3. STILI
const SQUADRE = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/dati/squadre.json'), 'utf8')).squadre;
const codici = (Array.isArray(SQUADRE) ? SQUADRE.map(s => s.codice || s.id) : Object.keys(SQUADRE)).filter(Boolean);
const stili = await pg.evaluate(codici => {
  const H = window.__pallanuoto, F = H.finte, conta = {}, larga = [], raffica = [], dietroV = [];
  const tutti = codici.flatMap(c => H.rose.tutti(c) || []);
  for (const g of tutti) {
    if (!g || g.ruolo === 0) continue;
    const st = F.stileFinta(g); conta[st] = (conta[st] || 0) + 1; const f = F.firmaFinta(g);
    if (st === 'larga') larga.push(f.verso === 'fuori' && !f.piegato);
    if (st === 'raffica') raffica.push(f.piegato);
    if (st === 'dietro') for (let r = 0; r < 1; r += 0.05) dietroV.push(F.versoFinta(g, r) === 'avanti');
  }
  return { conta, n: Object.values(conta).reduce((a, b) => a + b, 0), larga: larga.length && larga.every(Boolean), raffica: raffica.filter(Boolean).length / Math.max(1, raffica.length), dietro: dietroV.length && dietroV.every(Boolean), stili: Object.keys(F.FINTE) };
}, codici);
prova(stili.stili.length === 9 && stili.stili.every(s => (stili.conta[s] || 0) / stili.n >= 0.03),
  `nove stili tra ${stili.n} giocatori di movimento: ${stili.stili.map(s => `${s} ${Math.round(100 * (stili.conta[s] || 0) / stili.n)}%`).join(', ')}`);
prova(stili.larga && stili.raffica >= 0.8 && stili.dietro,
  `larga sempre da sinistra a destra a braccio teso, raffica a braccio piegato ${Math.round(stili.raffica * 100)}%, dietro la testa sempre avanti e indietro`);
await prepara(1, false, 'mista');
const mista = await pg.evaluate(() => {
  const H = window.__pallanuoto, p = H.teams[1].players[4], forme = [];
  for (let k = 0; k < 3; k++) {
    H.prova.startAct(p, 'fake', 0.16, () => H.regole && null); const a = p.act; forme.push({ stile: a.stileFinta, largo: +a.largo.toFixed(2), piegato: a.piegato });
    p.fakeCount = (p.fakeCount || 0) + 1; p.act = null;
  }
  return forme;
});
const [prima, seconda, terza] = mista;
prova(prima.stile === 'mista' && seconda.stile === 'mista' && seconda.piegato !== prima.piegato &&
  Math.abs(seconda.largo - prima.largo) > 0.4 && [prima, seconda].every(f => f.piegato === (f.largo < 0.5)) && terza.stile === 'polsoTeso',
  `mista: alterna i due bracci, poi sceglie la variante personale (${mista.map(f => f.stile + ' ' + f.largo).join(' → ')})`);
// Il polso flette sul piano del palmo: avambraccio, nodo mano e nocca media misurati sul GLB.
for(const lato of ['D','S']){
  await prepara(1,false,'polsoTeso');
  const polso=await pg.evaluate(lato=>{
    const H=window.__pallanuoto,t=H.teams[1],p=t.players[4],x0=p.x,z0=p.z;
    p.mano=lato;window.__formaFinta={stile:'polsoTeso',lato:-1,largo:.1};
    const aggiorna=()=>{Object.assign(p,{x:x0,z:z0,fx:t.dir,fz:0,vx:0,vz:0,oriz:0,decideT:99});window.__salta(1);};
    for(let i=0;i<40;i++)aggiorna();
    const C=p.mesh.corpo,O=C.ossa,m=O['mano'+lato],avam=O['avam'+lato],spalla=O['brac'+lato];
    const presa=C.prese[lato],medio=m.getObjectByName(lato==='D'?'rightHandMiddle1':'leftHandMiddle1');
    const punto=o=>o.getWorldPosition(m.position.clone());let minimo=180,massimo=-180,moto=0,base=null;
    for(let ciclo=0;ciclo<2;ciclo++){
      H.prova.startAct(p,'fake',.16,()=>{});const a=p.act;
      for(let i=0;i<80&&p.act===a;i++){
        aggiorna();if(ciclo===0||p.act!==a)continue;
        const polso=punto(m),lungo=punto(medio).sub(polso).normalize(),asse=polso.clone().sub(punto(avam)).normalize();
        const palmo=C.normaliPrese[lato].clone().applyQuaternion(presa.getWorldQuaternion(m.quaternion.clone()));
        const flex=Math.atan2(-asse.dot(palmo),asse.dot(lungo))*180/Math.PI;
        minimo=Math.min(minimo,flex);massimo=Math.max(massimo,flex);
        polso.sub(punto(spalla));if(!base)base=polso.clone();moto=Math.max(moto,polso.distanceTo(base));
      }
    }
    delete window.__formaFinta;return {minimo,massimo,moto};
  },lato);
  prova(polso.moto<.12&&polso.minimo < -8&&polso.massimo>14&&polso.massimo-polso.minimo<45,
    `solo polso CPU ${lato}: flessione locale da ${polso.minimo.toFixed(1)}° a ${polso.massimo.toFixed(1)}°, polso a ${polso.moto.toFixed(3)} m dalla sua posizione iniziale rispetto alla spalla`);
}

prova(errori.length === 0, `nessun errore nella pagina${errori.length ? ': ' + errori.slice(0, 3).join(' | ') : ''}`);
await browser.close(); await server.close();
console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
