// Rigore v0.84 (Ale: «rigore: la palla deve partire dall'acqua e il movimento deve essere continuo, altrimenti controfallo»).
// 1. Prima del gesto la palla disegnata sta in acqua dietro la spalla di chi tira; caricando la pesca dall'acqua e la alza.
// 2. Carica e rilascio senza fermarsi: il tiro parte.
// 3. Fermo a braccio carico oltre mezzo secondo: controfallo, palla al portiere avversario.
// 4. Il computer tira sempre con un movimento continuo.
// Uso: node tests/rigore-v084.mjs [--no-build] [--dist=cartella] [--foto]   (--foto salva due immagini in docs/immagini/, dalla v0.88 v088-rigore-*.png)
import { chromium } from 'playwright';
import { build, preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv.find(a => a.startsWith('--dist='))?.slice(7) || 'dist';
if (!process.argv.includes('--no-build')) await build({ root: ROOT, logLevel: 'warn', build:{outDir} });
const server = await preview({ root: ROOT, logLevel: 'warn', build:{outDir}, preview: { port: 4342, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errori = []; pg.on('pageerror', e => errori.push(e.message));
await pg.addInitScript(() => {
  let a = 41; window.__rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let now = 0; performance.now = () => now; window.requestAnimationFrame = cb => { window.__raf = cb; return 1; };
  window.__salta = n => { const R = window.__pallanuoto.renderer, d = R.render; R.render = () => {}; for (let i = 0; i < n; i++) { now += 1000 / 60; window.__raf(now); } R.render = d; };
  window.__conDisegno = () => { now += 1000 / 60; window.__raf(now); };      // un fotogramma disegnato (per le foto con H.vista)
});
await pg.goto(server.resolvedUrls.local[0]);
await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto', null, { timeout: 60000, polling: 100 });
let ok = true; const prova = (bene, testo) => { console.log(`${bene ? '✓' : '✗'} ${testo}`); if (!bene) ok = false; };
await pg.evaluate(() => { const H = window.__pallanuoto; H.scegliSquadre('ITA', 'HUN'); document.getElementById('goBtn').click(); window.__salta(420); });

const rigore = (squadra, umano) => pg.evaluate(({ squadra, umano }) => {
  const H = window.__pallanuoto, t = H.teams[squadra], g = H.game;
  H.replay?.interrompiReplay?.();
  g.autoplay = !umano; H.teams[0].human = umano; H.teams[1].human = false;
  Object.assign(g, { state: 'play', after: null, penalty: null });
  for (const q of H.allPlayers) Object.assign(q, { act: null, excluded: false, charging: false, chargeT: 0 });
  H.regole.setupPenalty(t, t.players[4]);
  g.state = 'play'; g.timer = 0; g.after = null;
  window.__salta(30);
  const s = g.penalty;
  // v0.88: la palla è dietro (prodotto con la direzione del tiratore negativo) e il braccio dietro la schiena
  const dietro = s ? +((s.ballVistaW[0] - s.x) * s.fx + (s.ballVistaW[2] - s.z) * s.fz).toFixed(2) : null;
  return { ok: !!s, ballY: s ? +s.ballVistaW[1].toFixed(2) : null, davanti: s ? s.davantiVista : null, dietro };
}, { squadra, umano });
const tasto = (tipo) => pg.evaluate(tipo => window.dispatchEvent(new KeyboardEvent(tipo, { code: 'KeyK' })), tipo);
const foto = async nome => {
  const dati = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty || H.ball.shooter;
    if (s) { const d = s.team.dir; H.vista = { pos: [s.x + d * 0.4, 0.45, s.z + 2.6], look: [s.x + d * 0.4, 0.25, s.z], fov: 38 }; }      // di lato, a pelo d'acqua
    window.__conDisegno(); const u = document.querySelector('canvas').toDataURL('image/png'); H.vista = null; return u; });
  fs.writeFileSync(path.join(ROOT, 'docs/immagini', nome), Buffer.from(dati.split(',')[1], 'base64'));
};

// 1-2. Italia (giocatore): palla in acqua, poi carica e rilascio continuo
const a = await rigore(0, true);
prova(a.ok && a.ballY !== null && a.ballY < 0.3 && a.davanti === 1 && a.dietro < -0.15, `v0.88: prima del gesto la palla è in acqua dietro chi tira, con il braccio dietro la schiena (altezza ${a.ballY} m, ${a.dietro} m dietro)`);
if (process.argv.includes('--foto')) await foto('v088-rigore-palla-dietro.png');
await tasto('keydown');
const pesca = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, y = []; for (let i = 0; i < 30; i++) { window.__salta(1); y.push(+s.ballVistaW[1].toFixed(2)); } return y; });
if (process.argv.includes('--foto')) await foto('v088-rigore-carica.png');
prova(pesca[0] < 0.35 && Math.max(...pesca) > 0.6, `caricando la palla viene pescata dall'acqua e alzata (da ${pesca[0]} a ${Math.max(...pesca)} m)`);
await pg.evaluate(() => window.__salta(10));
await tasto('keyup');
const tiro = await pg.evaluate(() => { const H = window.__pallanuoto; window.__salta(2); return { gesto: H.ball.shooter?.act?.kind || H.game.penalty?.act?.kind || null, volo: H.ball.state, kind: H.ball.kind }; });
prova(tiro.gesto === 'shot' || (tiro.volo === 'flight' && tiro.kind === 'shot'), `carica e rilascio in un solo movimento: il tiro parte (${tiro.gesto || tiro.kind})`);
await pg.evaluate(() => { window.__salta(120); window.__pallanuoto.replay?.interrompiReplay?.(); });

// 3. fermo a braccio carico: controfallo
await rigore(0, true);
await tasto('keydown');
const fermo = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, gk = H.teams[1].players[0];
  for (let i = 0; i < 60 * 1.6 && H.game.penalty; i++) window.__salta(1);
  return { controfallo: !H.game.penalty && H.ball.holder === gk, tiroLibero: !!gk.freeThrow, tiro: !!s.act }; });
await tasto('keyup');
prova(fermo.controfallo && fermo.tiroLibero && !fermo.tiro, `fermo a braccio carico oltre mezzo secondo: controfallo, palla al portiere avversario (${fermo.controfallo})`);
await pg.evaluate(() => { window.__salta(60); });

// 4. il computer tira con un movimento continuo
await rigore(1, false);
const cpu = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty; let tiro = false;
  for (let i = 0; i < 60 * 3 && !tiro; i++) { window.__salta(1); tiro = H.ball.shooter === s && H.ball.kind === 'shot'; }
  return { tiro, controfallo: H.ball.holder === H.teams[0].players[0] && !tiro }; });
prova(cpu.tiro && !cpu.controfallo, `il rigore del computer parte con un movimento continuo (${cpu.tiro})`);

// Traccia sul modello davvero disegnato. Nelle serie la carica continua ad
// avanzare anche a cronometro fermo; in partita la stessa presa è speculare.
for(const mano of ['D','S'])for(const dir of [1,-1]){
  const umano=dir===1;
  const r=await pg.evaluate(({mano,dir,umano})=>{
    const H=window.__pallanuoto, t=H.teams[0], o=H.teams[1];
    const p=t.players.find(q=>q.mano===mano&&!q.isGK)||t.players[4];
    const manoPrecedente=p.mano, versoPrecedente=t.dir;
    H.replay.interrompiReplay();
    Object.assign(H.game,{state:'play',after:null,penalty:null,arcade:null,rigoriFinali:null,autoplay:!umano});
    for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0});
    t.human=umano;o.human=false;t.dir=dir;o.dir=-dir;p.mano=mano;
    H.regole.setupPenalty(t,p);window.__salta(30);
    const os=p.mesh.corpo.ossa, polso=os['mano'+mano], v=polso.position.clone(), q=polso.quaternion.clone();
    const braccio=p.mesh.corpo.bracci[mano==='D'?1:-1];
    const traccia=[], tasto=tipo=>window.dispatchEvent(new KeyboardEvent(tipo,{code:'KeyK'}));
    function misura(){
      polso.getWorldQuaternion(q);
      const sx=os.bracD.getWorldPosition(v).clone().sub(os.bracS.getWorldPosition(v));
      const palma=braccio.mano.r.clone().applyQuaternion(q);
      const gomito=os['avam'+mano].getWorldPosition(v).clone();
      const spalla=os['brac'+mano].getWorldPosition(v).clone().sub(gomito);
      const avambraccio=polso.getWorldPosition(v).sub(gomito);
      const apertura=spalla.angleTo(avambraccio)*180/Math.PI;
      const sotto=p.ballVistaW[1]-p.mesh.corpo.prese[mano].getWorldPosition(v).y;
      return {p:p.ballVistaW.slice(),q:q.toArray(),pron:braccio.angolo,
        palma:[palma.x*dir,palma.y],apertura,sotto,fase:p.act?(p.act.t<p.act.wind?'salita':'lancio'):'raccolta',tw:Math.atan2(sx.x*dir,sx.z*dir)};
    }
    const attesa=misura();
    if(umano)tasto('keydown');
    for(let i=0;i<180;i++){
      if(umano&&i===64)tasto('keyup');
      window.__salta(1);
      if(H.ball.holder!==p)break;
      if(p.act||p.charging)traccia.push(misura());
    }
    const partita=H.ball.shooter===p&&H.ball.kind==='shot';
    p.mano=manoPrecedente;t.dir=versoPrecedente;o.dir=-versoPrecedente;
    const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    let polsoMax=0,spalleMax=0,minTratto=Infinity,pronazioneMax=0,picco=0;
    for(let j=1;j<traccia.length;j++){
      const a=traccia[j-1],b=traccia[j];
      pronazioneMax=Math.max(pronazioneMax,Math.abs(b.pron-a.pron)*180/Math.PI);
      const dot=Math.abs(a.q.reduce((sum,v,k)=>sum+v*b.q[k],0));
      const passo=2*Math.acos(Math.min(1,dot))*180/Math.PI;
      if(passo>polsoMax){polsoMax=passo;picco=j;}
      spalleMax=Math.max(spalleMax,Math.abs(Math.atan2(Math.sin(b.tw-a.tw),Math.cos(b.tw-a.tw)))*180/Math.PI);
      if(j>=12)minTratto=Math.min(minTratto,dist(traccia[j-6].p,b.p));
    }
    const orientamento=m=>m?.palma.map(n=>n.toFixed(2)).join('/');
    const alta=traccia.findIndex(f=>f.p[1]>.50), salita=alta>=0?traccia.slice(0,alta):[];
    const apice=traccia.reduce((a,f,i)=>f.p[1]>traccia[a].p[1]?i:a,0);
    const massimoSostegno=f=>Math.max(f.palma[0],f.palma[1]);
    return {partita,frames:traccia.length,polsoMax,spalleMax,minTratto,pronazioneMax,picco,
      fase:traccia[picco]?.fase,inizio:orientamento(traccia[0]),fine:orientamento(traccia.at(-1)),
      nome:p.name, attesa, visibile:Math.min(...traccia.slice(0,apice+1).map(massimoSostegno)),
      versoPorta:traccia.at(-1)?.palma[0],salita:salita.length,gomito:traccia[0]?.apertura,
      sostegno:Math.min(...salita.map(f=>f.sotto)),verticale:Math.min(...salita.map(f=>f.palma[1]))};
  },{mano,dir,umano});
  prova(r.partita&&r.frames>=15&&r.minTratto>.003&&r.polsoMax<23&&r.spalleMax<6&&r.pronazioneMax<6&&r.versoPorta>.18
    &&r.salita>=3&&r.sostegno>.015&&r.verticale>.25&&r.gomito<150&&r.visibile>.15
    &&r.attesa.apertura<135&&r.attesa.palma[1]>.55&&r.attesa.sotto>.025&&r.attesa.p[1]<.14,
    `rigore ${umano?'manuale':'CPU'} ${r.nome}, mano ${mano} verso ${dir}: ${r.frames} pose, palla almeno ${(r.minTratto*100).toFixed(1)} cm/100 ms, salti massimi polso ${r.polsoMax.toFixed(1)}° in ${r.fase} al fotogramma ${r.picco} (pronazione massima ${r.pronazioneMax.toFixed(1)}°) e spalle ${r.spalleMax.toFixed(1)}°/fotogramma; normale del palmo (porta/alto) ${r.inizio} → ${r.fine}; primi ${r.salita} fotogrammi, gomito iniziale ${r.gomito?.toFixed(0)}°, palmo sotto la palla di almeno ${(r.sostegno*100).toFixed(1)} cm (verticale ${r.verticale.toFixed(2)}); prima del comando gomito ${r.attesa.apertura.toFixed(0)}°, palmo sotto di ${(r.attesa.sotto*100).toFixed(1)} cm, palla a ${(r.attesa.p[1]*100).toFixed(1)} cm. Fino all’apice, miglior componente alto/porta ≥${r.visibile.toFixed(2)}`);
}
prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.slice(0, 2).join(' | ') : ''));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nRigore v0.84: tutte le prove superate' : '\nRigore v0.84: prove NON superate');
process.exit(ok ? 0 : 1);
