// Rigore v0.84 (Ale: «rigore: la palla deve partire dall'acqua e il movimento deve essere continuo, altrimenti controfallo»).
// 1. Prima del gesto la palla disegnata sta in acqua dietro la spalla di chi tira; caricando la pesca dall'acqua e la alza.
// 2. Carica e rilascio senza fermarsi: il tiro parte.
// 3. v2.29: il movimento non si ferma mai, nemmeno tenendo premuto: la palla parte entro 1,5 s dall'inizio e va fuori, senza controfallo.
// 4. Il computer tira sempre con un movimento continuo.
// Uso: node tests/rigore-v084.mjs [--no-build] [--dist=cartella] [--foto]   (--foto salva due immagini in docs/immagini/, dalla v0.88 v088-rigore-*.png)
import { GESTO } from '../src/ritmo.js';
import { chromium } from 'playwright';
import { quotaGalleggiamentoVistaPalla, raggioVistaPalla } from '../src/grafica/dimensioni-palla.js';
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
  window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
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
prova(a.ok && a.ballY !== null && a.ballY < 0.3 && a.davanti === 1 && a.dietro < -0.15, `v0.88: prima del gesto la palla galleggia dal lato del braccio, leggermente dietro la spalla (altezza ${a.ballY} m, ${a.dietro} m dietro)`);
if (process.argv.includes('--foto')) await foto('v088-rigore-palla-dietro.png');
await tasto('keydown');
const pesca = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, y = []; for (let i = 0; i < 50; i++) { window.__salta(1); y.push(+s.ballVistaW[1].toFixed(2)); } return y; });
if (process.argv.includes('--foto')) await foto('v088-rigore-carica.png');
prova(pesca[0] < 0.35 && Math.max(...pesca) > 0.6, `caricando la palla viene pescata dall'acqua e alzata (da ${pesca[0]} a ${Math.max(...pesca)} m)`);
await pg.evaluate(() => window.__salta(10));
await tasto('keyup');
const tiro = await pg.evaluate(() => { const H = window.__pallanuoto; for (let f = 0; f < 30 && !H.game.penalty?.act; f++) window.__salta(1); return { gesto: H.ball.shooter?.act?.kind || H.game.penalty?.act?.kind || null, volo: H.ball.state, kind: H.ball.kind }; });
prova(tiro.gesto === 'shot' || (tiro.volo === 'flight' && tiro.kind === 'shot'), `carica e rilascio in un solo movimento: il tiro parte (${tiro.gesto || tiro.kind})`);
await pg.evaluate(() => { window.__salta(120); window.__pallanuoto.replay?.interrompiReplay?.(); });

// 3. TIRO tenuto: il movimento va avanti da solo
await rigore(0, true);
await tasto('keydown');
const fermo = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, gk = H.teams[1].players[0];
  const A = H.game.arcade, gol = H.teams[0].score; let t = 0;
  for (let i = 0; i < 60 * 1.8 && H.ball.holder === s; i++) { window.__salta(1); t = A.tenuto; }
  const tiro = H.ball.kind==='shot'&&H.ball.shooter===s, controfallo = H.game.rimessaLaterale?.tipo==='controfallo';
  let toccata = false; for (let i = 0; i < 90; i++) { window.__salta(1); toccata ||= !!H.ball.toccoPortiere || H.ball.holder === gk && H.game.state === 'play' && i < 20; }
  return { t: +t.toFixed(2), tiro, controfallo, tardi: A.rilascio?.tardi, gol: H.teams[0].score > gol, toccata }; });
await tasto('keyup');
prova(fermo.tiro && fermo.t < 1.7 && fermo.tardi && !fermo.controfallo && !fermo.gol && !fermo.toccata, `TIRO tenuto troppo: il movimento si conclude e la palla va fuori (${JSON.stringify(fermo)})`);
await pg.evaluate(() => { window.__salta(60); });

// 4. il computer tira con un movimento continuo
await rigore(1, false);
const cpu = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty; let tiro = false;
  for (let i = 0; i < 60 * 3 && !tiro; i++) { window.__salta(1); tiro = H.ball.shooter === s && H.ball.kind === 'shot'; }
  return { tiro, controfallo: H.ball.holder === H.teams[0].players[0] && !tiro }; });
prova(cpu.tiro && !cpu.controfallo, `il rigore del computer parte con un movimento continuo (${cpu.tiro})`);

// Traccia sul modello davvero disegnato. Nelle serie la carica continua ad
// avanzare anche a cronometro fermo; in partita la stessa presa è speculare.
const casiGesto=[
  {mano:'D',dir:1,modo:'mirino',tenuta:64},{mano:'S',dir:1,modo:'mirino',tenuta:64},
  {mano:'D',dir:-1,modo:'CPU',tenuta:0},{mano:'S',dir:-1,modo:'CPU',tenuta:0},
  {mano:'S',dir:-1,modo:'tocco breve',tenuta:4},{mano:'D',dir:1,modo:'portiere umano',tenuta:0}
];
for(const caso of casiGesto){
  const {mano,dir,modo}=caso;
  const r=await pg.evaluate(({mano,dir,modo,tenuta,quotaAcqua,raggio})=>{
    const H=window.__pallanuoto, t=H.teams[0], o=H.teams[1];
    const umano=modo==='mirino'||modo==='tocco breve',portiereUmano=modo==='portiere umano';
    const p=t.players.find(q=>q.mano===mano&&!q.isGK)||t.players[4];
    const manoPrecedente=p.mano, versoPrecedente=t.dir;
    H.replay.interrompiReplay();
    Object.assign(H.game,{state:'play',after:null,penalty:null,arcade:null,rigoriFinali:null,autoplay:!umano&&!portiereUmano});
    for(const q of H.allPlayers)Object.assign(q,{act:null,excluded:false,charging:false,chargeT:0});
    t.human=umano;o.human=portiereUmano;t.dir=dir;o.dir=-dir;p.mano=mano;
    H.ball.raccordoPresa={x:p.x+2,y:.8,z:p.z+1,t:H.game.time};p.autoBattutaT=H.game.time;
    H.regole.setupPenalty(t,p);
    const nuovaPresa=H.ball.raccordoPresa===null&&p.autoBattutaT===null;window.__salta(30);
    const os=p.mesh.corpo.ossa, polso=os['mano'+mano], v=polso.position.clone(), q=polso.quaternion.clone();
    const braccio=p.mesh.corpo.bracci[mano==='D'?1:-1];
    const traccia=[], tasto=tipo=>window.dispatchEvent(new KeyboardEvent(tipo,{code:'KeyK'}));
    function misura(){
      polso.getWorldQuaternion(q);
      const sx=os.bracD.getWorldPosition(v).clone().sub(os.bracS.getWorldPosition(v));
      const palma=braccio.mano.r.clone().applyQuaternion(q);
      const gomito=os['avam'+mano].getWorldPosition(v).clone(), spalla=os['brac'+mano].getWorldPosition(v).clone();
      const h=polso.getWorldPosition(v).clone(), ang=spalla.clone().sub(gomito).angleTo(h.clone().sub(gomito))*180/Math.PI;
      const b=p.ballVistaW, centro=os.testa.getWorldPosition(v).clone();
      const presa=p.mesh.corpo.prese[mano].getWorldPosition(v).clone();
      return {corpo:p.mesh.g.position.toArray(),p:b?.slice(),visiva:b?H.ball3d.position.distanceTo(v.set(b[0],Math.max(b[1],quotaAcqua),b[2])):0,mano:h.toArray(),q:q.toArray(),pron:braccio.angolo,palma:[palma.x*dir,palma.y],
        apertura:ang,sopra:b?presa.y-b[1]:null,
        distanzaPalla:b?Math.hypot(presa.x-b[0],presa.y-b[1],presa.z-b[2]):null,
        distanzaLaterale:b?Math.hypot(presa.x-b[0],presa.z-b[2]):null,
        sopraTesta:b?b[1]-centro.y:null,dietroTesta:b?(centro.x-b[0])*dir:null,tw:Math.atan2(sx.x*dir,sx.z*dir)};
    }
    const attesa=misura(), dopo=[];let partita=false;
    if(umano)tasto('keydown');
    for(let i=0;i<180;i++){
      if(umano&&i===tenuta)tasto('keyup');
      window.__salta(1);
      if(H.ball.holder!==p){
        if(!dopo.length)partita=H.ball.shooter===p&&H.ball.kind==='shot';
        dopo.push(misura());if(dopo.length>=10)break;
      }else if(p.act||p.charging)traccia.push(misura());
    }
    p.mano=manoPrecedente;t.dir=versoPrecedente;o.dir=-versoPrecedente;
    const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    let polsoMax=0,spalleMax=0,minTratto=Infinity,pronazioneMax=0,passoCorpoMax=0;
    const sequenza=[attesa,...traccia,...dopo];
    for(let j=1;j<sequenza.length;j++){
      const a=sequenza[j-1],b=sequenza[j];
      passoCorpoMax=Math.max(passoCorpoMax,dist(a.corpo,b.corpo));
      pronazioneMax=Math.max(pronazioneMax,Math.abs(b.pron-a.pron)*180/Math.PI);
      const dot=Math.abs(a.q.reduce((sum,v,k)=>sum+v*b.q[k],0));
      polsoMax=Math.max(polsoMax,2*Math.acos(Math.min(1,dot))*180/Math.PI);
      spalleMax=Math.max(spalleMax,Math.abs(Math.atan2(Math.sin(b.tw-a.tw),Math.cos(b.tw-a.tw)))*180/Math.PI);
      if(j>=6&&j<=traccia.length)minTratto=Math.min(minTratto,dist(sequenza[j-6].mano,b.mano));
    }
    const sotto=traccia.find(f=>f.sopra<-.015&&f.palma[1]>.10);
    const carichi=traccia.filter(f=>f.dietroTesta>.10), apice=carichi.sort((a,b)=>b.sopraTesta-a.sopraTesta)[0];
    const ultimo=traccia.at(-1), indice=traccia.indexOf(apice), inizio=traccia.findIndex(f=>f.p[1]>.15);
    const velocita=(primo,fine)=>{let metri=0;for(let i=primo+1;i<=fine;i++)metri+=dist(traccia[i].p,traccia[i-1].p);
      return fine>primo?metri*60/(fine-primo):0;};
    const finePesca=traccia.indexOf(sotto),acqua=[attesa,...traccia.slice(0,finePesca+1)];
    const diFianco=acqua.filter(f=>Math.abs(f.sopra)<raggio*.45);
    const ultimoDecimo=traccia.slice(-7);
    const passoGomito=Math.max(...ultimoDecimo.slice(1).map((f,i)=>Math.abs(f.apertura-ultimoDecimo[i].apertura)));
    const armamento=carichi.filter(f=>f.sopraTesta>.10);
    return {partita,nuovaPresa,
      passoCorpoMax,centroFermo:Math.max(...acqua.map(f=>dist(f.p,attesa.p))),
      minimoPalmo:Math.min(attesa.distanzaPalla,...traccia.map(f=>f.distanzaPalla)),
      maxSullAcqua:Math.max(...acqua.map(f=>f.distanzaPalla)),
      fianco:diFianco.length?Math.max(...diFianco.map(f=>f.distanzaLaterale)):null,
      gomitoArmato:armamento.length?Math.min(...armamento.map(f=>f.apertura)):null,
      gomitoPrima:ultimoDecimo[0]?.apertura,gomitoDistacco:ultimo?.apertura,passoGomito,
      scartoVista:Math.max(...traccia.map(f=>f.visiva)),frames:traccia.length,nome:p.name,polsoMax,spalleMax,minTratto,pronazioneMax,attesa,
      distanzaPresa:Math.max(...traccia.map(f=>f.distanzaPalla),attesa.distanzaPalla),
      quotaRaccolta:sotto?.p[1], sopraTesta:apice?.sopraTesta,dietroTesta:apice?.dietroTesta,
      velocitaRaccolta:velocita(Math.max(0,inizio),indice),velocitaFrusta:velocita(traccia.length-7,traccia.length-1),
      versoPorta:ultimo?.palma[0],accompagna:dopo[3]?(dopo[3].mano[0]-ultimo.mano[0])*dir:0};
  },{...caso,quotaAcqua:quotaGalleggiamentoVistaPalla,raggio:raggioVistaPalla});
  // v1.57: polso e pronazione hanno un limite per fotogramma del gesto (21° e 5,8 rad/s); un fotogramma di partita vale GESTO di gesto
  const n=x=>Number.isFinite(x)?x.toFixed(2):'assente';
  prova(r.partita&&r.nuovaPresa&&r.scartoVista<.003&&r.frames>=15&&r.minTratto>.002&&r.polsoMax<23*GESTO&&r.spalleMax<6&&r.pronazioneMax<6*GESTO
    &&r.attesa.apertura>140&&r.attesa.apertura<177&&Math.abs(r.attesa.tw)<.27&&r.attesa.palma[1]<-.55&&r.attesa.sopra>.025&&r.attesa.p[1]<.14
    &&r.passoCorpoMax<.065&&r.minimoPalmo>=raggioVistaPalla-.018&&r.maxSullAcqua<=raggioVistaPalla+.025&&r.fianco>=raggioVistaPalla-.022&&r.centroFermo<.04
    &&r.passoGomito<22&&r.gomitoArmato!==null&&r.gomitoDistacco>140&&r.gomitoDistacco-r.gomitoArmato>12&&r.gomitoDistacco-r.gomitoPrima>6
    &&r.quotaRaccolta<.28&&r.distanzaPresa<.20&&r.sopraTesta>.19&&r.dietroTesta>.10&&r.velocitaFrusta>r.velocitaRaccolta*1.25&&r.versoPorta>.18&&r.accompagna>.007,
    `rigore ${modo} ${r.nome}, ${mano} verso ${dir}. Attesa gomito ${n(r.attesa.apertura)}°, spalle ${n(r.attesa.tw*180/Math.PI)}°, palmo verticale ${n(r.attesa.palma[1])}, ${n(r.attesa.sopra*100)} cm sopra la palla; raccolta da sotto a quota ${n(r.quotaRaccolta)} m (palmo a ${n(100*r.minimoPalmo)}–${n(100*r.distanzaPresa)} cm; passaggio laterale ${n(100*r.fianco)} cm; centro in acqua si muove di ${n(100*r.centroFermo)} cm). Gomito in carica ${n(r.gomitoArmato)}°, 100 ms prima ${n(r.gomitoPrima)}°, al distacco ${n(r.gomitoDistacco)}° (massimo ${n(r.passoGomito)}° per frame). Carica ${n(r.sopraTesta)} m sopra e ${n(r.dietroTesta)} m dietro il centro della testa. Velocità raccolta/frusta ${n(r.velocitaRaccolta)}/${n(r.velocitaFrusta)} m/s, palmo verso porta ${n(r.versoPorta)}, accompagnamento avanti ${n(r.accompagna*100)} cm. In 100 ms mano ≥${n(r.minTratto*100)} cm, passo massimo del corpo ${n(r.passoCorpoMax*100)} cm/frame; balzi polso/pronazione/spalle ${n(r.polsoMax)}°/${n(r.pronazioneMax)}°/${n(r.spalleMax)}° per frame.`);
}
// Un tocco breve appena prima del limite deve finire la raccolta anche se
// l'orologio è fermo nella serie. La scadenza senza comando resta a 7 s.
const ultimoIstante=await pg.evaluate(()=>{
  const H=window.__pallanuoto,g=H.game;
  H.replay.interrompiReplay();
  Object.assign(g,{state:'play',period:4,clock:.001,shot:20,penalty:null,after:null,rigoriFinali:null,arcade:null,
    autoplay:false,torneoMatch:{id:'prova-raccolta-rigore',tipo:'mondiali',nazionale:H.teams[0].codice}});
  H.teams[0].human=true;H.teams[1].human=false;H.teams[0].score=H.teams[1].score=2;
  for(const p of H.allPlayers)Object.assign(p,{excluded:false,pf:0,act:null,charging:false,chargeT:0});
  H.regole.giveBall(H.teams[0].players[4]);window.__salta(1);
  const s=g.rigoriFinali;s.primo=s.turno=0;
  for(let f=0;f<140&&s.fase==='attesa';f++)window.__salta(1);
  const p=g.penalty;s.tempoTiro=6.9;
  const key=tipo=>window.dispatchEvent(new KeyboardEvent(tipo,{code:'KeyK'}));
  key('keydown');window.__salta(2);key('keyup');window.__salta(1);
  const inTempo=s.tempoTiro<7&&H.game.arcade?.inizio;
  for(let f=0;f<110&&s.fase==='tiro'&&H.ball.holder===p;f++)window.__salta(1);
  return inTempo&&H.ball.shooter===p&&H.ball.kind==='shot'&&g.clock===0;
});
prova(ultimoIstante,'serie finale: comando a meno di un decimo dal limite, raccolta e distacco effettivo a cronometro fermo');
prova(!errori.length, 'nessun errore nella pagina' + (errori.length ? ': ' + errori.slice(0, 2).join(' | ') : ''));
await browser.close(); await new Promise(r => server.httpServer.close(r));
console.log(ok ? '\nRigore v0.84: tutte le prove superate' : '\nRigore v0.84: prove NON superate');
process.exit(ok ? 0 : 1);
