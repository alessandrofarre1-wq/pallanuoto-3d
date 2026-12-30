// Rigore v0.84 (Ale: «rigore: la palla deve partire dall'acqua e il movimento deve essere continuo, altrimenti controfallo»).
// 1. Prima del gesto la palla disegnata sta in acqua dietro la spalla di chi tira, e ci resta finché TIRO è premuto (v2.74: si sceglie da fermi).
// 2. Alzato il dito il corpo fa tutto di seguito: la mano, sopra la palla, la pesca dall'acqua, la alza e tira.
// 3. Tenendo TIRO troppo il movimento parte da solo: la palla va fuori, senza controfallo.
// 4. Il computer tira sempre con un movimento continuo.
// 5. v2.74 (video di Ale): in attesa la spalla libera guarda la porta e il braccio è disteso con la mano sopra la palla; allo stacco le spalle hanno
//    già girato oltre il fronte e il busto pende in avanti. Destri e mancini speculari.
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
  return { ok: !!s, ballY: s ? +s.ballVistaW[1].toFixed(2) : null, dietro };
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
prova(a.ok && a.ballY !== null && a.ballY < 0.3 && a.dietro < -0.15, `v0.88: prima del gesto la palla galleggia dal lato del braccio, leggermente dietro la spalla (altezza ${a.ballY} m, ${a.dietro} m dietro)`);
if (process.argv.includes('--foto')) await foto('v088-rigore-palla-dietro.png');
await tasto('keydown');
const premuto = await pg.evaluate(() => { const s = window.__pallanuoto.game.penalty, y = [], c = [], t = s.mesh.corpo.ossa.testa, v = t.position.clone();
  for (let i = 0; i < 41; i++) { window.__salta(1); y.push(s.ballVistaW[1]); c.push(t.getWorldPosition(v).y); } return { palla: +Math.max(...y).toFixed(2), testa: +(Math.max(...c) - c[0]).toFixed(2) }; });
prova(premuto.palla < 0.3 && premuto.testa < 0.1, `mentre si tiene TIRO la palla resta in acqua e il corpo resta basso (palla al massimo a ${premuto.palla} m, testa su di ${premuto.testa} m)`);
await tasto('keyup');
const pesca = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, y = []; let gesto = null; for (let i = 0; i < 80 && H.ball.holder === s; i++) { window.__salta(1); gesto ||= s.act?.kind; if (H.ball.holder === s) y.push(+s.ballVistaW[1].toFixed(2)); } return { y, gesto, volo: H.ball.state, kind: H.ball.kind }; });
if (process.argv.includes('--foto')) await foto('v088-rigore-carica.png');
prova(pesca.y[0] < 0.35 && Math.max(...pesca.y) > 0.6, `alzato il dito la palla viene pescata dall'acqua e alzata (da ${pesca.y[0]} a ${Math.max(...pesca.y)} m)`);
prova(pesca.gesto === 'shot' && pesca.volo === 'flight' && pesca.kind === 'shot' && pesca.y.length >= 50 && pesca.y.length <= 58, `un solo movimento: la palla parte ${pesca.y.length} fotogrammi (0,82 s veri) dopo il dito alzato (${pesca.gesto}, ${pesca.kind})`);
await pg.evaluate(() => { window.__salta(120); window.__pallanuoto.replay?.interrompiReplay?.(); });

// 3. TIRO tenuto: il movimento va avanti da solo
await rigore(0, true);
await tasto('keydown');
const fermo = await pg.evaluate(() => { const H = window.__pallanuoto, s = H.game.penalty, gk = H.teams[1].players[0];
  const A = H.game.arcade, gol = H.teams[0].score; let t = 0;
  for (let i = 0; i < 60 * 2.4 && H.ball.holder === s; i++) { window.__salta(1); t = A.tenuto; }
  const tiro = H.ball.kind==='shot'&&H.ball.shooter===s, controfallo = H.game.rimessaLaterale?.tipo==='controfallo';
  let toccata = false; for (let i = 0; i < 90; i++) { window.__salta(1); toccata ||= !!H.ball.toccoPortiere || H.ball.holder === gk && H.game.state === 'play' && i < 20; }
  return { t: +t.toFixed(2), tiro, controfallo, tardi: A.rilascio?.tardi, gol: H.teams[0].score > gol, toccata }; });
await tasto('keyup');
prova(fermo.tiro && fermo.t < 2.05 && fermo.tardi && !fermo.controfallo && !fermo.gol && !fermo.toccata, `TIRO tenuto troppo: il movimento si conclude e la palla va fuori (${JSON.stringify(fermo)})`);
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
  {mano:'D',dir:1,modo:'mirino',tenuta:41},{mano:'S',dir:1,modo:'mirino',tenuta:41},
  {mano:'D',dir:-1,modo:'CPU',tenuta:0},{mano:'S',dir:-1,modo:'CPU',tenuta:0},
  {mano:'S',dir:-1,modo:'tocco breve',tenuta:4},{mano:'D',dir:1,modo:'portiere umano',tenuta:0}
];
for(const caso of casiGesto){
  const {mano,dir,modo}=caso;
  const r=await pg.evaluate(({mano,dir,modo,tenuta,raggio})=>{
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
      return {corpo:p.mesh.g.position.toArray(),p:b?.slice(),visiva:b?H.ball3d.position.distanceTo(v.set(b[0],b[1],b[2])):0,mano:h.toArray(),q:q.toArray(),pron:braccio.angolo,palma:[palma.x*dir,palma.y],
        apertura:ang,sopra:b?presa.y-b[1]:null,
        distanzaPalla:b?Math.hypot(presa.x-b[0],presa.y-b[1],presa.z-b[2]):null,
        distanzaLaterale:b?Math.hypot(presa.x-b[0],presa.z-b[2]):null,
        sopraTesta:b?b[1]-centro.y:null,dietroTesta:b?(centro.x-b[0])*dir:null,tw:Math.atan2(sx.x*dir,sx.z*dir),
        chiuso:Math.asin(Math.max(-1,Math.min(1,-h.clone().sub(gomito).normalize().dot(palma))))*180/Math.PI,
        busto:(()=>{const s=os.bracD.getWorldPosition(v).clone().add(os.bracS.getWorldPosition(v)).multiplyScalar(.5).sub(os.bacino.getWorldPosition(v));return Math.atan2(s.x*dir,s.y)*180/Math.PI;})()};
    }
    const attesa=misura(), dopo=[];let partita=false;
    if(umano)tasto('keydown');
    for(let i=0;i<220;i++){
      if(umano&&i===tenuta)tasto('keyup');
      window.__salta(1);
      if(H.ball.holder!==p){
        if(!dopo.length)partita=H.ball.shooter===p&&H.ball.kind==='shot';
        dopo.push(misura());if(dopo.length>=10)break;
      }else if(p.act||p.charging)traccia.push(misura());
    }
    p.mano=manoPrecedente;t.dir=versoPrecedente;o.dir=-versoPrecedente;
    const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    let polsoMax=0,polsoDopo=0,spalleMax=0,minTratto=Infinity,pronazioneMax=0,passoCorpoMax=0;
    const sequenza=[attesa,...traccia,...dopo];
    for(let j=1;j<sequenza.length;j++){
      const a=sequenza[j-1],b=sequenza[j];
      passoCorpoMax=Math.max(passoCorpoMax,dist(a.corpo,b.corpo));
      pronazioneMax=Math.max(pronazioneMax,Math.abs(b.pron-a.pron)*180/Math.PI);
      const dot=Math.abs(a.q.reduce((sum,v,k)=>sum+v*b.q[k],0));
      const giro=2*Math.acos(Math.min(1,dot))*180/Math.PI;if(j<=traccia.length)polsoMax=Math.max(polsoMax,giro);else polsoDopo=Math.max(polsoDopo,giro);
      spalleMax=Math.max(spalleMax,Math.abs(Math.atan2(Math.sin(b.tw-a.tw),Math.cos(b.tw-a.tw)))*180/Math.PI);
      if(j>=6&&j<=traccia.length)minTratto=Math.min(minTratto,dist(sequenza[j-6].mano,b.mano));
    }
    // v2.74: la mano sta sempre sopra la palla finché è in acqua e la tira fuori tenendola dall'alto (Ale: «l'errore è che la mano è sopra la palla, non sotto»)
    const acqua=[attesa,...traccia.slice(0,Math.max(0,traccia.findIndex(f=>f.p[1]>.14)))], fuoriAcqua=traccia.find(f=>f.p[1]>.2);
    const carichi=traccia.filter(f=>f.dietroTesta>.10), apice=carichi.sort((a,b)=>b.sopraTesta-a.sopraTesta)[0];
    const ultimo=traccia.at(-1), indice=traccia.indexOf(apice), inizio=traccia.findIndex(f=>f.p[1]>.15);
    const velocita=(primo,fine)=>{let metri=0;for(let i=primo+1;i<=fine;i++)metri+=dist(traccia[i].p,traccia[i-1].p);
      return fine>primo?metri*60/(fine-primo):0;};
    const ultimoDecimo=traccia.slice(-7);
    const passoGomito=Math.max(...ultimoDecimo.slice(1).map((f,i)=>Math.abs(f.apertura-ultimoDecimo[i].apertura)));
    const lato=mano==='S'?-1:1, gomitoPiegato=Math.min(...traccia.slice(-14).map(f=>f.apertura));
    return {partita,nuovaPresa,
      passoCorpoMax,centroFermo:Math.max(...acqua.map(f=>dist(f.p,attesa.p))),
      minimoPalmo:Math.min(attesa.distanzaPalla,...traccia.map(f=>f.distanzaPalla)),
      maxSullAcqua:Math.max(...acqua.map(f=>f.distanzaPalla)),
      manoSopra:Math.min(...acqua.map(f=>f.sopra)),sopraFuori:fuoriAcqua?.sopra,gomitoPiegato,gomitoDistacco:ultimo?.apertura,passoGomito,
      spalleAttesa:-lato*attesa.tw*180/Math.PI,spalleStacco:-lato*ultimo?.tw*180/Math.PI,busto:ultimo?.busto,bustoDopo:dopo[5]?.busto,polsoChiuso:Math.max(...dopo.map(f=>f.chiuso)),
      scartoVista:Math.max(...traccia.map(f=>f.visiva)),frames:traccia.length,nome:p.name,polsoMax,polsoDopo,spalleMax,minTratto,pronazioneMax,attesa,
      distanzaPresa:Math.max(...traccia.map(f=>f.distanzaPalla),attesa.distanzaPalla),
      sopraTesta:apice?.sopraTesta,dietroTesta:apice?.dietroTesta,
      velocitaRaccolta:velocita(Math.max(0,inizio),indice),velocitaFrusta:velocita(traccia.length-7,traccia.length-1),
      versoPorta:ultimo?.palma[0],accompagna:dopo[3]?(dopo[3].mano[0]-ultimo.mano[0])*dir:0};
  },{...caso,raggio:raggioVistaPalla});
  // v1.57: polso e pronazione hanno un limite per fotogramma del gesto (21° e 5,8 rad/s); un fotogramma di partita vale GESTO di gesto
  const n=x=>Number.isFinite(x)?x.toFixed(2):'assente';
  // v2.74: nel video le spalle girano di circa 90° nell'ultimo decimo (fino a 15° per fotogramma, fino a 23 quando un fotogramma del gioco dura di più) e, lasciata
  // la palla, il polso si chiude e la mano cade in giù in tre fotogrammi (Ale: «devi chiudere il polso»)
  prova(r.partita&&r.nuovaPresa&&r.scartoVista<.003&&r.frames>=15&&r.minTratto>.0002&&r.polsoMax<50&&r.polsoDopo<62&&r.spalleMax<24&&r.pronazioneMax<6*GESTO
    &&r.attesa.apertura>140&&r.attesa.apertura<177&&r.spalleAttesa>65&&r.spalleAttesa<95&&r.attesa.palma[1]<-.55&&r.attesa.sopra>.025&&r.attesa.p[1]<.14
    &&r.passoCorpoMax<.065&&r.minimoPalmo>=raggioVistaPalla-.018&&r.maxSullAcqua<=raggioVistaPalla+.025&&r.manoSopra>.025&&r.sopraFuori>.025
    &&r.passoGomito<27&&r.gomitoPiegato<135&&r.gomitoDistacco>140&&r.spalleStacco<-30&&r.spalleStacco>-60&&r.busto>7&&r.busto<30&&r.bustoDopo>r.busto+4&&r.polsoChiuso>60&&r.polsoChiuso<90
    &&r.distanzaPresa<.20&&r.sopraTesta>.19&&r.dietroTesta>.10&&r.velocitaFrusta>r.velocitaRaccolta*1.25&&r.versoPorta>.18&&r.accompagna>.007,
    `rigore ${modo} ${r.nome}, ${mano} verso ${dir}. Attesa: gomito ${n(r.attesa.apertura)}°, spalla libera verso la porta ${n(r.spalleAttesa)}°, palmo verticale ${n(r.attesa.palma[1])}, mano ${n(100*r.manoSopra)} cm sopra la palla in acqua e ${n(100*r.sopraFuori)} quando esce (palmo a ${n(100*r.minimoPalmo)}–${n(100*r.distanzaPresa)} cm). Gomito piegato fino a ${n(r.gomitoPiegato)}°, al distacco ${n(r.gomitoDistacco)}° (massimo ${n(r.passoGomito)}° per frame); allo stacco spalle a ${n(r.spalleStacco)}° e busto avanti di ${n(r.busto)}°, un decimo dopo di ${n(r.bustoDopo)}° con il polso chiuso fino a ${n(r.polsoChiuso)}°. Palla ${n(r.sopraTesta)} m sopra e ${n(r.dietroTesta)} m dietro il centro della testa. Velocità raccolta/frusta ${n(r.velocitaRaccolta)}/${n(r.velocitaFrusta)} m/s, palmo verso porta ${n(r.versoPorta)}, accompagnamento avanti ${n(100*r.accompagna)} cm; passo massimo del corpo ${n(100*r.passoCorpoMax)} cm/frame; balzi polso ${n(r.polsoMax)}° fino allo stacco e ${n(r.polsoDopo)}° mentre si chiude, pronazione/spalle ${n(r.pronazioneMax)}°/${n(r.spalleMax)}° per frame.`);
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
