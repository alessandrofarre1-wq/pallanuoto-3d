// Rigore arcade v1.18 (spunto H di Ale: «per il rigore devi cambiare inquadratura e far vedere solo la porta [...] una versione arcade
// in cui bisogna fare qualcosa per essere precisi e segnare o parare»). Nel browser, con la squadra di Ale:
// A. tira Ale: inquadratura sulla porta, solo levetta e TIRO; la levetta muove il punto nel verso dello schermo; tenendo TIRO
//    la dispersione diminuisce fino a PRONTO; al rilascio la palla parte entro il margine calcolato e la regia torna in diretta;
//    fermo troppo a lungo = controfallo; dopo 7 s il tiro parte da solo.
// B. para Ale: comanda il portiere, che aspetta con le mani basse; TIRO diventa TUFFO; il tiratore del computer aspetta, carica e
//    tira; un tuffo nel punto giusto poco prima che il braccio parta para quasi sempre (a volte bloccando a due mani), troppo presto
//    il portiere ricade con le mani alte, troppo tardi o dal lato sbagliato è gol, senza tuffo è quasi sempre gol.
//    Poi Ale tira negli angoli a PRONTO contro il portiere del computer: segna circa quanto nella realtà (77-80%).
// C. computer contro computer: nessun mirino (partite e taratura identiche a prima); oggetti e triangoli nei limiti dell'iPhone.
// Uso: node tests/rigore-arcade-v118.mjs [--no-build] [--foto=cartella]
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOTO = process.argv.find(a => a.startsWith('--foto='))?.slice(7);
if (FOTO) fs.mkdirSync(FOTO, { recursive: true });
if (!process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn' });
const server = await preview({ root: ROOT, logLevel: 'warn', preview: { port: 4381, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
  let a = 118;
  window.__semeRigore = () => a >>> 0;
  window.__impostaSemeRigore = seme => { a=seme|0; };
  window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = (n, osserva) => { const R = window.__pallanuoto.renderer, d = R.render; R.render = osserva || (() => {}); for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
  window.__conDisegno = () => { now += 1000 / 60; window.__raf(now); };
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
// Ogni scena ha già presentato il fotogramma. Salvarlo non deve avanzare il gioco e cambiare i tiri del campione.
const foto = async nome => { if (FOTO) await pg.screenshot({ path: path.join(FOTO, nome + '.png') }); };
async function verificaPunto(nome) {
  const d=await pg.evaluate(()=>{
    const H=window.__pallanuoto, A=H.arcade.stato();
    const punto=H.ball3d.parent.getObjectByName('mira-sulla-porta'), mat=punto.material;
    const c=mat.map.image, row=c.getContext('2d').getImageData(0,c.height/2,c.width,1).data;
    let bianchi=0, disegnati=0;
    for(let i=0;i<row.length;i+=4){
      if(row[i+3]<128)continue;
      disegnati++;
      if(Math.min(row[i],row[i+1],row[i+2])>245)bianchi++;
    }
    const scala=punto.scale.y*H.camera.projectionMatrix.elements[5]*innerHeight/2/c.height;
    const a=punto.position.clone().project(H.camera);
    return {visibile:punto.visible&&mat.name==='punto-rigore'&&!mat.sizeAttenuation,
      errore:punto.position.distanceTo(H.camera.position.clone().set(A.gx,A.mira.y,A.mira.z)),
      diametro:disegnati*scala,bianco:bianchi*scala,css:[(a.x+1)*innerWidth/2,(1-a.y)*innerHeight/2]};
  });
  prova(d.visibile&&d.errore<1e-6&&d.diametro>=8&&d.diametro<=11&&d.bianco>=6&&d.bianco<=d.diametro-1,
    `${nome}: punto bianco ${d.bianco.toFixed(1)} px, con bordo ${d.diametro.toFixed(1)} px, centro (${d.css.map(v=>v.toFixed(1)).join(', ')}) px sulla mira effettiva`);
}
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(420);
  // aiuti della prova: punto della porta sullo schermo (-1..1) e rigore pulito per la squadra indicata
  window.__schermo = (x, y, z) => { const v = H.camera.position.clone().set(x, y, z).project(H.camera); return { x: +v.x.toFixed(3), y: +v.y.toFixed(3) }; };
  window.__rigore = (squadra, { autoplay = false } = {}) => {
    const t = H.teams[squadra], g = H.game;
    H.replay?.interrompiReplay?.(); H.cronaca.svuota();
    g.autoplay = autoplay; H.teams[0].human = !autoplay; H.teams[1].human = false;
    Object.assign(g, { state: 'play', after: null, penalty: null, rigoriFinali: null, menuTempi: null, clock: 300, shot: 28 });
    for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, charging: false, chargeT: 0, freeThrow: false, stamina: 1 });
    H.regole.setupPenalty(t, t.players[4]);
    g.state = 'play'; g.timer = 0; g.after = null;
    window.__salta(2);
    return !!g.arcade;
  };
  window.__tasto = (tipo, code) => window.dispatchEvent(new KeyboardEvent(tipo, { code }));
  // segue il tiro fino all'esito: gol (punteggio), parata (il portiere tocca), fuori o palo
  window.__esito = squadra => { const H2 = window.__pallanuoto, prima = H2.teams[squadra].score, gk = H2.teams[1 - squadra].players[0]; let toccata = false, piano = null;
    const gx = 12.5 * H2.teams[squadra].dir;
    for (let i = 0; i < 200; i++) { window.__salta(1);
      if (H2.ball.toccoPortiere || H2.ball.holder === gk) toccata = true;
      if (!piano && Math.abs(H2.ball.x) >= Math.abs(gx) - 0.02) piano = { y: +H2.ball.y.toFixed(3), z: +H2.ball.z.toFixed(3) };
      if (H2.teams[squadra].score > prima) return { gol: true, piano };
      if (H2.game.state !== 'play' && !H2.ball.inRete) break;
      if (H2.ball.state !== 'flight' && i > 30) break; }
    return { gol: H2.teams[squadra].score > prima, parata: toccata, piano }; };
});

// ---------------- A. tira Ale ----------------
const a0 = await pg.evaluate(() => { const H = window.__pallanuoto, avviato = window.__rigore(0); window.__salta(40); window.__conDisegno();
  const A = H.game.arcade, s = A.s, gx = A.s.team.dir * 12.5, b = document.querySelector('.tb[data-b="shoot"]');
  const nascosto = q => getComputedStyle(document.querySelector(q)).display === 'none';
  return { avviato, ruolo: A.ruolo, fase: A.fase, ctrl: H.ctrl === s, classe: document.body.classList.contains('rigore-arcade'),
    passa: nascosto('.tb[data-b="pass"]'), sprint: nascosto('.tb[data-b="sprint"]'), cambia: nascosto('.tb[data-b="sw"]'), tiro: !nascosto('.tb[data-b="shoot"]'),
    etichetta: b.querySelector('b').textContent + ' · ' + b.querySelector('small').textContent,
    fov: +H.camera.fov.toFixed(1), centro: window.__schermo(gx, 0.45, 0), pali: [window.__schermo(gx, 0.45, -1.5), window.__schermo(gx, 0.45, 1.5)],
    tiratore: window.__schermo(s.x, 0.3, s.z), mira: window.__schermo(gx, A.mira.y, A.mira.z) }; });
prova(a0.avviato && a0.ruolo === 'tiro' && a0.fase === 'mira' && a0.ctrl, `A1. rigore di Ale: si gioca con il mirino (${a0.ruolo}, ${a0.fase})`);
prova(a0.classe && a0.passa && a0.sprint && a0.cambia && a0.tiro && /^TIRO · tieni premuto$/.test(a0.etichetta), `A2. restano solo levetta e TIRO («${a0.etichetta}»)`);
const largo = Math.abs(a0.pali[1].x - a0.pali[0].x);
prova(a0.fov < 30 && Math.abs(a0.centro.x) < 0.25 && Math.abs(a0.centro.y) < 0.5 && largo > 0.5 && Math.abs(a0.tiratore.x) < 1 && Math.abs(a0.tiratore.y) < 1,
  `A3. inquadratura sulla porta: porta al centro (${a0.centro.x}, ${a0.centro.y}), larga ${largo.toFixed(2)} dello schermo, tiratore in vista, fov ${a0.fov}`);
await foto('rigore-tiro-mira');
await verificaPunto('Tiratore, prima di caricare');
const a1 = await pg.evaluate(() => { const H = window.__pallanuoto, A = H.game.arcade, gx = A.s.team.dir * 12.5, z0 = A.mira.z, y0 = A.mira.y, s0 = window.__schermo(gx, y0, z0);
  window.__tasto('keydown', 'ArrowRight'); window.__salta(20); window.__tasto('keyup', 'ArrowRight');
  window.__tasto('keydown', 'ArrowUp'); window.__salta(10); window.__tasto('keyup', 'ArrowUp'); window.__salta(1);
  const s1 = window.__schermo(gx, A.mira.y, A.mira.z);
  return { dz: +(A.mira.z - z0).toFixed(2), dy: +(A.mira.y - y0).toFixed(2), dx: +(s1.x - s0.x).toFixed(3), dsy: +(s1.y - s0.y).toFixed(3), ancora: H.game.penalty === A.s && !A.s.act }; });
prova(a1.ancora && Math.abs(a1.dz) > 0.5 && a1.dx > 0.05 && a1.dy > 0.15 && a1.dsy > 0.02, `A4. la levetta muove il mirino come sullo schermo: destra → a destra (${a1.dx}), su → più alto (${a1.dsy}); ${a1.dz} m di lato, ${a1.dy} m in altezza`);
const a2 = await pg.evaluate(() => { const H = window.__pallanuoto, A = H.game.arcade, st = () => H.arcade.stato(), r = [];
  window.__tasto('keydown', 'KeyK');
  for (let i = 0; i < 54; i++) { window.__salta(1); r.push(st().raggio); }
  const b = document.querySelector('.tb[data-b="shoot"]'); window.__conDisegno();
  return { inizio: +r[0].toFixed(3), meta: +r[26].toFixed(3), fine: +r.at(-1).toFixed(3), pronto: st().pronto, etichetta: b.querySelector('small').textContent, oro: b.classList.contains('massimo'),
    sempreGiu: r.every((v, i) => i === 0 || v <= r[i - 1] + 1e-9), minimo: +H.arcade.raggio(A.s, 0.9).toFixed(3) }; });
prova(a2.inizio > 0.6 && a2.meta < a2.inizio && a2.fine <= a2.minimo + 0.02 && a2.sempreGiu, `A5. tenendo TIRO la dispersione si riduce: ${a2.inizio} → ${a2.meta} → ${a2.fine} m (minimo del tiratore ${a2.minimo})`);
prova(a2.pronto && a2.etichetta === 'PRONTO' && a2.oro, `A6. alla carica piena PRONTO e tasto oro («${a2.etichetta}»)`);
await foto('rigore-tiro-pronto');
await verificaPunto('Tiratore, dopo lo spostamento e la carica');
const a3 = await pg.evaluate(() => { const H = window.__pallanuoto, A = H.game.arcade, s = A.s;
  // il portiere del computer lontano dalla linea del tiro: si misura dove entra la palla
  const gk = H.teams[1].players[0]; gk.z = -Math.sign(A.mira.z) * 1.2;
  window.__tasto('keyup', 'KeyK'); window.__salta(1);
  const R = A.rilascio, d = Math.hypot(R.punto.z - R.mira.z, R.punto.y - R.mira.y);
  let volo = false; for (let i = 0; i < 30 && !volo; i++) { window.__salta(1); volo = H.ball.state === 'flight' && H.ball.shooter === s; }
  H.renderer.domElement.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,changedTouches:[]}));      // v1.70: qui si tira con la tastiera, che toglie i tasti; il dito sull'acqua li rimette
  window.__salta(3); window.__conDisegno();      // il pannello si aggiorna ogni 0,05 s
  const fov = +H.camera.fov.toFixed(1), fase = H.game.arcade?.fase || null, classe = document.body.classList.contains('rigore-arcade');
  const crossZ = H.ball.crossZ, esito = window.__esito(0);
  return { gesto: volo, r: +R.r.toFixed(3), d: +d.toFixed(3), punto: R.punto, crossZ, fov, fase, classe, esito,
    passa: getComputedStyle(document.querySelector('.tb[data-b="pass"]')).display !== 'none' }; });
prova(a3.gesto && a3.d <= a3.r + 1e-6 && Math.abs(a3.crossZ - a3.punto.z) < 1e-6, `A7. al rilascio il tiro resta entro la dispersione prevista (${a3.d} m dal punto scelto, massimo ${a3.r} m)`);
const scarto = a3.esito.piano ? Math.hypot(a3.esito.piano.z - a3.punto.z, a3.esito.piano.y - a3.punto.y) : null;
prova(scarto !== null && scarto < 0.3, `A8. la palla arriva sulla linea di porta nel punto scelto (scarto ${scarto?.toFixed(2)} m, ${a3.esito.gol ? 'gol' : 'non gol'})`);
prova(a3.fov > 30 && a3.fase !== 'mira' && !a3.classe && a3.passa, `A9. partito il tiro la regia torna quella di sempre (fov ${a3.fov}) e tornano gli altri tasti`);
await pg.evaluate(() => { window.__salta(60); window.__pallanuoto.replay?.interrompiReplay?.(); });
const a4 = await pg.evaluate(() => { const H = window.__pallanuoto; window.__rigore(0); const s = H.game.penalty, gk = H.teams[1].players[0];
  window.__tasto('keydown', 'KeyK'); for (let i = 0; i < 60 * 1.6 && H.game.penalty; i++) window.__salta(1); window.__tasto('keyup', 'KeyK');
  const r=H.game.rimessaLaterale, assegnato=!H.game.penalty&&r?.tipo==='controfallo'&&r.battitore===gk;
  const tiro=s.act?.kind==='shot'||(H.ball.kind==='shot'&&H.ball.shooter===s), arcade=!!H.game.arcade;
  for(let i=0;i<600&&r&&H.game.rimessaLaterale===r;i++)window.__salta(1);
  return { controfallo: assegnato && H.game.state==='play' && H.ball.holder===gk && !!gk.freeThrow, tiro, arcade }; });
prova(a4.controfallo && !a4.tiro && !a4.arcade, `A10. fermo con TIRO tenuto oltre la carica piena: controfallo, palla al portiere (${a4.controfallo})`);
await pg.evaluate(() => window.__salta(60));
const a5 = await pg.evaluate(() => { const H = window.__pallanuoto; window.__rigore(0); const s = H.game.penalty; let tiro = false, t = 0;
  for (let i = 0; i < 60 * 8 && !tiro; i++) { window.__salta(1); tiro = H.ball.shooter === s && H.ball.kind === 'shot' && H.ball.state === 'flight'; t = H.game.penT; }
  return { tiro, t: +t.toFixed(2) }; });
prova(a5.tiro && a5.t > 7, `A11. senza toccare nulla, dopo 7 s il tiro parte da solo (${a5.t} s)`);
await pg.evaluate(() => { window.__salta(150); window.__pallanuoto.replay?.interrompiReplay?.(); });

// ---------------- B. para Ale ----------------
const b0 = await pg.evaluate(() => { const H = window.__pallanuoto; window.__rigore(1); window.__salta(20); window.__conDisegno();
  const A = H.game.arcade, gk = H.teams[0].players[0], b = document.querySelector('.tb[data-b="shoot"]'), T = gk.tentativoPortiere;
  const mani = T ? [T.giunti.hR[1], T.giunti.hL[1]].map(v => +v.toFixed(3)) : null, spalle = T ? +T.giunti.sR[1].toFixed(3) : null;
  return { ruolo: A?.ruolo, ctrl: H.ctrl === gk, manuale: gk.portiereManuale, etichetta: b.querySelector('b').textContent + ' · ' + b.querySelector('small').textContent,
    ancora: H.ball.holder === A.s, fov: +H.camera.fov.toFixed(1), centro: window.__schermo(A.s.team.dir * 12.5, 0.45, 0), attesa: !!T?.arcade && !!T?.inAttesaLettura, mani, spalle }; });
prova(b0.ruolo === 'parata' && b0.ctrl && b0.manuale && /^TUFFO · /.test(b0.etichetta), `B1. rigore contro: Ale comanda il portiere e TIRO diventa TUFFO («${b0.etichetta}»)`);
prova(b0.ancora && b0.fov < 30 && Math.abs(b0.centro.x) < 0.25, `B2. stessa inquadratura sulla porta, il tiratore non ha ancora tirato (${b0.centro.x})`);
prova(b0.attesa && b0.mani && b0.mani.every(y => y < b0.spalle - 0.02), `B3. il portiere aspetta con le mani basse sull'acqua (mani ${b0.mani}, spalle ${b0.spalle})`);
await foto('rigore-parata');
await verificaPunto('Portiere, scelta del tuffo');
// B0 osserva solo l'attesa. Il suo tiratore sarà anche il primo a battere nella serie:
// chiudiamo la scena attraverso il motore prima di chiedergli un nuovo rigore.
await pg.evaluate(()=>{
  const H=window.__pallanuoto;
  H.game.penalty=null;
  window.__salta(1);
  if(H.game.arcade||H.teams[0].players[0].portiereManuale)throw new Error('B0: rigore ancora aperto');
});

// serie di rigori contro: anticipo del tuffo rispetto al braccio del tiratore che parte in avanti (s); null = nessun tuffo.
// mira: 'giusto' sul bersaglio del tiratore, 'lato' sul lato opposto
const serie = (anticipo, n, mira = 'giusto', confronto = null) => pg.evaluate(({ anticipo, n, mira, confronto }) => { const H = window.__pallanuoto, out = [];
  for (let k = 0; k < n; k++) {
    if(confronto)window.__impostaSemeRigore(118+k*7919);
    window.__rigore(1); const A = H.game.arcade, P = A.tiratore, gk = H.teams[0].players[0];
    // Col tuffo corretto il motore prepara la serie. Negli altri casi riparte dallo stesso
    // piano e dalla stessa dispersione iniziale: una respinta precedente non cambia le condizioni del tiro successivo.
    if(confronto?.[k]){
      Object.assign(P,structuredClone(confronto[k].piano));
      window.__impostaSemeRigore(confronto[k].seme);
    }
    const ingresso=confronto?{piano:structuredClone(P),seme:window.__semeRigore()}:null;
    if(mira==='centrale'||mira==='inAsse')P.bersaglio={z:mira==='inAsse'?0:(k%2?1:-1)*.12,y:.74};
    A.mira.z = mira === 'lato' ? -P.bersaglio.z : P.bersaglio.z; A.mira.y = P.bersaglio.y;
    let premuto = false, partito = false, ctrlDopo = null, tRel = null, intento=null;
    for (let i = 0; i < 60 * 6; i++) {
      if (A.rilascio && tRel == null) tRel = H.game.time;
      const ora = anticipo == null ? false : anticipo >= 0 ? A.s.charging && !A.s.act && A.tenuto >= P.durata - anticipo - 1e-9 : tRel != null && H.game.time >= tRel - anticipo - 1e-6;
      if (ora && !premuto) { window.__tasto('keydown', 'KeyK'); premuto = true; }
      window.__salta(1);
      const gesto=gk.tuffoArcade;
      if(!intento&&gesto?.tuffo&&!gesto.ricaduta){
        const [x,,z]=gesto.bersaglio;
        const lato=-(x-gk.x)*gesto.fz+(z-gk.z)*gesto.fx;
        intento={dueMani:gesto.dueMani,latoMano:gesto.latoMano,lato};
      }
      if (premuto) window.__tasto('keyup', 'KeyK');
      if (!partito && H.ball.state === 'flight' && H.ball.kind === 'shot') {
        partito = true; ctrlDopo = H.ctrl !== gk;
        if(mira==='inAsse'){
          // Sonda calibrata dopo il rilascio del vero tiratore: una traiettoria
          // esattamente sul piano di simmetria dei palmi permette di verificare
          // il doppio contatto distinto dai tiri con dispersione della serie precedente.
          const B=H.ball,xB=gk.x-A.s.team.dir*.35;
          const v=H.palla.velocitaDiLancio(B.x,B.y,0,xB,.74,0,Math.abs(xB-B.x)/17.5,0);
          Object.assign(B,v,{z:0});
        }
      }
      if (partito && (premuto || anticipo == null || anticipo >= 0)) break;
    }
    const cambio = !!A.cambioLato, ricaduta = !!(gk.tuffoArcade?.ricaduta || gk.tentativoPortiere?.ricaduta);
    let due = false; const e = window.__esito(1); if (H.ball.contattoPortiere?.dueMani) due = true;
    out.push({ ingresso,partito, ctrlDopo, cambio, ricaduta, due, intento, bloccata: due && H.ball.holder === gk, gol: e.gol, parata: !!e.parata && !e.gol });
    window.__salta(150); H.replay?.interrompiReplay?.(); window.__salta(5);
    out.at(-1).chiuso = !H.game.arcade && !gk.portiereManuale;
  }
  return out; }, { anticipo, n, mira, confronto });
const conta = (l, k) => l.filter(x => x[k]).length, segni = l => l.map(x => (x.cambio ? 'c' : '') + (x.ricaduta ? 'r' : '') + (x.gol ? 'G' : x.bloccata ? 'B' : x.parata ? 'P' : 'F')).join(' ');
const giusto=await serie(0.1,10,'giusto',[]), piani=giusto.map(x=>x.ingresso);
const nessuno=await serie(null,8,'giusto',piani),presto=await serie(0.45,8,'giusto',piani);
const tardi=await serie(-0.2,6,'giusto',piani),lato=await serie(0.1,6,'lato',piani);
console.log(`  (G gol, P parata, B bloccata a due mani, F fuori; c cambio di lato, r ricaduta)\n  tuffo giusto: ${segni(giusto)}\n  nessun tuffo: ${segni(nessuno)}\n  0,45 s troppo presto: ${segni(presto)}\n  0,2 s in ritardo: ${segni(tardi)}\n  lato sbagliato: ${segni(lato)}`);
const tutti = [...giusto, ...nessuno, ...presto, ...tardi, ...lato];
prova([nessuno,presto,tardi,lato].every(gruppo=>gruppo.every((r,i)=>
  r.ingresso.seme===piani[i].seme&&JSON.stringify(r.ingresso.piano)===JSON.stringify(piani[i].piano))),
  'B. Tuffo giusto, anticipato, tardivo, assente e dal lato opposto confrontati sugli stessi tiri');
prova(tutti.every(x => x.partito), 'B4. il tiratore del computer tira sempre entro il tempo');
prova(conta(giusto, 'parata') >= 7, `B5. tuffo nel punto giusto poco prima che il braccio parta in avanti: ${conta(giusto, 'parata')} parate su 10`);
const angolati=giusto.filter(x=>Math.abs(x.intento?.lato)>.65);
prova(angolati.length>=3&&angolati.every(x=>!x.intento.dueMani&&!x.due&&x.intento.latoMano===Math.sign(x.intento.lato)),
  `B6a. sui ${angolati.length} tuffi negli angoli usa la mano del lato scelto`);
prova(conta(nessuno, 'gol') >= 7, `B7. senza tuffo: ${conta(nessuno, 'gol')} gol su 8`);
prova(conta(presto, 'gol') >= 5 && conta(presto, 'ricaduta') >= 4, `B8. troppo presto il portiere ricade con le mani alte: ${conta(presto, 'gol')} gol su 8, ${conta(presto, 'ricaduta')} ricadute`);
prova(conta(tardi, 'gol') >= 5, `B9. troppo tardi non arriva: ${conta(tardi, 'gol')} gol su 6`);
prova(conta(lato, 'gol') >= 5, `B10. lato sbagliato: ${conta(lato, 'gol')} gol su 6`);
prova(tutti.every(x => x.ctrlDopo !== false && x.chiuso), 'B11. partito il tiro il comando torna al giocatore di prima; finito il rigore il portiere torna a muoversi da solo');

// tira Ale negli angoli a PRONTO contro il portiere del computer (riferimento reale: 77-80% di rigori segnati; con 140 tiri della
// sonda l'82%). Su 30 tiri si accetta dal 57% al 93%: il portiere non le para tutte e Ale non le segna tutte.
const a6 = await pg.evaluate(() => { const H = window.__pallanuoto, out = []; let s0 = 4242; window.__impostaSemeRigore(s0); const caso = () => (s0 = s0 * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 30; k++) {
    window.__rigore(0); const A = H.game.arcade, t = H.teams[0], prima = t.score;
    A.mira.z = (caso() < 0.5 ? -1 : 1) * (1 + caso() * 0.25); A.mira.y = caso() < 0.5 ? 0.2 + caso() * 0.1 : 0.62 + caso() * 0.14;
    window.__tasto('keydown', 'KeyK'); window.__salta(54); window.__tasto('keyup', 'KeyK');
    const e = window.__esito(0), P = A.portiere;
    out.push({ gol: e.gol, tuffo: A.tuffoT != null, segno: (P.centro ? 'm' : P.lato ? (P.altezza ? 'L' : 'l') : 'x') + (e.gol ? 'G' : e.parata ? 'P' : 'F') });
    window.__salta(150); H.replay?.interrompiReplay?.();
  }
  return { gol: out.filter(x => x.gol).length, tuffi: out.filter(x => x.tuffo).length, n: out.length, segni: out.map(x => x.segno).join(' ') }; });
console.log(`  (portiere: L lato e altezza intuiti, l solo il lato, x lato sbagliato, m resta al centro)\n  tiri di Ale: ${a6.segni}`);
prova(a6.gol >= 17 && a6.gol <= 28 && a6.tuffi === a6.n, `A12. tiri di Ale negli angoli a PRONTO: ${a6.gol} gol su ${a6.n} (${Math.round(a6.gol / a6.n * 100)}%), il portiere del computer si tuffa sempre`);

const centrali=await serie(.1,16,'centrale');
const predisposte=centrali.filter(x=>x.intento?.dueMani).length,prese=conta(centrali,'bloccata');
prova(predisposte>0&&predisposte<centrali.length&&prese<=predisposte,
  `B6b. tiri meno angolati con dispersione: ${predisposte}/${centrali.length} predisposizioni a due mani, ${prese} bloccate a due mani`);
const inAsse=await serie(.1,12,'inAsse'),doppie=conta(inAsse,'bloccata');
prova(doppie>0&&inAsse.every(q=>!q.bloccata||q.intento?.dueMani),
  `B6c. tiro di controllo sul piano dei due palmi: ${doppie}/${inAsse.length} bloccate fisiche a due mani`);

// ---------------- C. computer contro computer e limiti ----------------
const c0 = await pg.evaluate(() => { const H = window.__pallanuoto, avviato = window.__rigore(1, { autoplay: true }); const s = H.game.penalty; let tiro = false;
  for (let i = 0; i < 60 * 3 && !tiro; i++) { window.__salta(1); tiro = H.ball.shooter === s && H.ball.kind === 'shot'; }
  return { avviato, arcade: !!H.game.arcade, tiro, t: +H.game.penT.toFixed(2) }; });
prova(!c0.avviato && !c0.arcade && c0.tiro && c0.t < 2.2, `C1. computer contro computer: rigore di sempre, senza mirino (tiro a ${c0.t} s)`);
await pg.evaluate(() => { window.__salta(150); window.__pallanuoto.replay?.interrompiReplay?.(); });
const c1 = await pg.evaluate(() => { const H = window.__pallanuoto, R = H.renderer, misura = () => { R.info.reset(); H.__ridisegna(); return { calls: R.info.render.calls, tri: R.info.render.triangles }; };
  window.__rigore(0); window.__salta(30); window.__conDisegno(); const tiro = misura();
  window.__rigore(1); window.__salta(30); window.__conDisegno(); const parata = misura(); return { tiro, parata }; });
prova([c1.tiro, c1.parata].every(m => m.calls < 100 && m.tri < 150000), `C2. limiti iPhone nel rigore: tira Ale ${c1.tiro.calls} oggetti e ${c1.tiro.tri} triangoli, para Ale ${c1.parata.calls} e ${c1.parata.tri}`);

// Primo fotogramma realmente presentato dalla LINEA DI TIRO. La ripresa
// conserva anche la mano sul pallone prima di una raccolta che dura oltre 0,9 s.
const linea = await pg.evaluate(() => {
  const H = window.__pallanuoto, att = H.teams[0];
  H.replay.forzaRegistrazione = true;
  try {
    for (let tentativo = 0; tentativo < 5; tentativo++) {
      window.__rigore(0);
      const s = H.game.penalty, arco = H.game.arcade;
      window.__tasto('keydown', tentativo % 2 ? 'ArrowLeft' : 'ArrowRight');
      window.__salta(30);
      window.__tasto('keyup', tentativo % 2 ? 'ArrowLeft' : 'ArrowRight');
      window.__salta(12);
      window.__tasto('keydown', 'KeyK'); window.__salta(57);
      const tenuto = arco.tenuto;
      window.__tasto('keyup', 'KeyK');
      if (!window.__esito(att.idx).gol) continue;
      let primo = null;
      const osserva = () => {
        if (primo || H.replay.statoReplay()?.fase !== 'replay') return;
        const d = H.replay.diagnostica();
        if (d.faseCamera !== 'linea') return;
        const prima = d.riprese.find(r => r.vista === 'linea').finestra[0];
        const e = d.eventi, palla = H.ball3d.position;
        const presa = s.mesh.corpo.prese[s.mano].getWorldPosition(palla.clone());
        primo = { tenuto, prima, raccolta: e.raccoltaRigore, rilascio: e.rilascio, quota: palla.y, sopra: presa.y - palla.y };
      };
      for (let i = 0; i < 540 && !primo; i++) window.__salta(1, osserva);
      return primo;
    }
    return null;
  } finally { H.replay.forzaRegistrazione = false; H.replay.interrompiReplay(); }
});
prova(linea && linea.tenuto > .9 && Number.isFinite(linea.raccolta) && linea.rilascio - linea.raccolta > .9
  && linea.prima <= Math.max(0, linea.raccolta - 1 / 30) + 1e-6 && linea.quota < .14 && linea.sopra > .025,
  `C3. rigore tenuto oltre 0,9 s: LINEA DI TIRO parte con la mano sulla palla in acqua (${linea ? `inizio ${linea.prima.toFixed(2)}, raccolta ${linea.raccolta?.toFixed(2)}, palla a ${(linea.quota * 100).toFixed(1)} cm, presa sopra di ${(linea.sopra * 100).toFixed(1)} cm` : 'nessun primo fotogramma'})`);

prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.slice(0, 2).join(' | ') : ''));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nRigore arcade v1.18: tutte le prove superate' : '\nRigore arcade v1.18: prove NON superate');
process.exit(ok ? 0 : 1);
