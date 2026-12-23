import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
globalThis.window={__rnd:()=>{throw new Error('La percezione pura non deve estrarre il caso');}};
const {osservaPallaPortiere,pallaVisibilePortiere,sagomaOcclusione}=await import('../src/lettura-portiere.js');
const {creaAttesaPortiere,creaTentativoPortiere,avanzaTentativoPortiere,concludiTentativoPortiere,stimaArrivoPortiere,bracciaAbboccate}=await import('../src/parata-portiere.js');
const {contattoPortiere}=await import('../src/contatto-portiere.js');
const {probabilitaTentativo}=await import('../src/decisione-parata.js');
const {PARATA_PORTIERE,FINTA_LATO,pesata}=await import('../src/taratura.js');
const vicino=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-8,`${msg}: ${a} / ${b}`);
const finite=t=>assert.ok([...Object.values(t.giunti),...t.sfere.map(s=>s.centro),...t.sferePrima.map(s=>s.centro)].flat().every(Number.isFinite),'sagoma sempre finita');
const sorgente=await readFile(new URL('../src/fisica.js',import.meta.url),'utf8');
const ramoFinta=sorgente.slice(sorgente.indexOf('function gkFinta('),sorgente.indexOf('const voloDi='));
const ramoPortiere=sorgente.slice(sorgente.indexOf('let tempoPortieri='),sorgente.indexOf('function toccoPortiere('));

// Il ramo reale della fisica viene eseguito con il contesto numerico, senza
// renderer/Rapier/browser. Non riscriviamo la decisione del portiere nel test.
function scena(dir=1,human=true,{schermato=false,alto=false,metadata=1,caso=.42}={}){
  const att={dir,human:!human,players:[]},def={dir:-dir,human,players:[]};
  const gk={uid:1,num:1,scheda:{},team:def,isGK:true,x:11.8*dir,z:0,fx:-dir,fz:0,
    vx:0,vz:0,stamina:1,s:{rif:85,res:75}};
  const altroGK={...gk,uid:2,scheda:{},team:att,x:-11.8*dir,fx:dir};
  const tiratore={uid:3,team:att,x:4*dir,z:0,fx:dir,fz:0};
  const schermo={uid:4,team:def,x:8*dir,z:schermato?0:4,fx:-dir,fz:0,oriz:0,biteUntil:1000};
  att.players=[altroGK,tiratore];def.players=[gk,schermo];
  const ball={state:'flight',kind:'shot',daTiro:true,shooter:tiratore,revisioneTiro:1,flightT:0,
    x:4*dir,y:alto?1.6:.5,z:0,vx:(metadata===1?20:29)*dir,vy:metadata*31,vz:metadata*13,
    distTiro:8.5,angoloTiro:1,shotPower:.9,tipoTiro:'perimetro',gkZ0:0,gkVz0:0};
  // Cambiare destinazioni interne non deve nemmeno leggerle nel ramo GK.
  for(const k of ['crossZ','crossY','tx','ty','tz'])Object.defineProperty(ball,k,{get(){throw new Error('Metadata nascosto letto: '+k);}});
  const game={time:10},allPlayers=[gk,altroGK,tiratore,schermo];
  const contesto={ball,game,teams:[att,def],allPlayers,other:t=>t===att?def:att,HL:12.5,RAGGIO:.1106,
    creaAttesaPortiere,creaTentativoPortiere,avanzaTentativoPortiere,concludiTentativoPortiere,stimaArrivoPortiere,bracciaAbboccate,
    osservaPallaPortiere,probabilitaTentativo,rnd:()=>caso,rif01:p=>(pesata(p.s.rif)-40)/59,pesata,
    fintaLatoAttiva:p=>p.fintaLato||0,FINTA_LATO,PARATA_PORTIERE,PARATA_SUP:.06,DIFF_GK:()=>1};
  const passo=new Function(...Object.keys(contesto),ramoFinta+ramoPortiere+'\nreturn dt=>{tempoPortieri+=dt;return portiereSulTiro(dt);};')(...Object.values(contesto));
  const aggiorna=(t,dt=1/60)=>{
    ball.flightT=t;ball.x=(4+20*t)*dir;ball.y=(alto?1.6:.5)+1.4*t-4.9*t*t;ball.z=1.6*t*dir;
    game.time=10+t;passo(dt);finite(ball.tentativoPortiere);return ball.tentativoPortiere;
  };
  return {ball,gk,schermo,allPlayers,game,aggiorna,passo};
}

let casi=0;
for(const dir of [1,-1])for(const human of [true,false]){
  const a=scena(dir,human,{metadata:1}),b=scena(dir,human,{metadata:-1});
  for(const s of [a,b]){
    const attesa=s.aggiorna(0);
    assert.equal(attesa.inAttesaLettura,true);assert.equal(attesa.bersaglio,null);
    assert.equal(s.gk.letturaPallaPortiere.lettura,null,'il solo rilascio non svela la traiettoria');
    const prima=JSON.stringify(attesa.giunti);s.ball.flightT=.008;avanzaTentativoPortiere(attesa,s.gk,s.ball,.008+1/60);
    assert.equal(JSON.stringify(attesa.giunti),prima,'nessun braccio orientato prima della lettura');
  }
  const ta=a.aggiorna(1/60),tb=b.aggiorna(1/60);
  assert.equal(ta.inAttesaLettura,undefined);
  assert.deepEqual(ta.bersaglio,tb.bersaglio,'velocità interne diverse con le stesse osservazioni danno lo stesso bersaglio');
  assert.equal(ta.probabilita,tb.probabilita);assert.equal(ta.reazione,tb.reazione);
  vicino(a.gk.letturaPallaPortiere.lettura.vx,20*dir,'velocità orizzontale osservata');
  vicino(a.gk.letturaPallaPortiere.lettura.vz,1.6*dir,'direzione laterale osservata');
  vicino(a.gk.letturaPallaPortiere.lettura.vy,1.4-9.8/60,'velocità verticale all’ultimo campione');

  for(const lato of [1,-1]){
    const s=scena(dir,human);s.gk.fintaLato=lato*dir;s.aggiorna(0);const t=s.aggiorna(1/60);
    assert.equal(Math.sign(t.bersaglio[2]),dir);
    if(lato===1)vicino(t.reazione,ta.reazione,'finta sullo stesso lato: nessun ritardo aggiunto');
    else vicino(t.reazione-ta.reazione,FINTA_LATO.parataLontano*.2,'finta opposta ancora efficace');
  }
  const s=scena(dir,human,{schermato:true});
  for(const tempo of [0,1/60,2/60])assert.equal(s.aggiorna(tempo).inAttesaLettura,true,'corpo/testa schermano il tiro basso');
  assert.equal(s.gk.letturaPallaPortiere.prima,null);
  s.schermo.z=1.5*dir;
  assert.equal(s.aggiorna(.1).inAttesaLettura,true,'primo avvistamento senza destinazione anticipata');
  const letta=s.aggiorna(.1+1/60);
  vicino(letta.voloInizio+letta.reazione-(ta.voloInizio+ta.reazione),.1,'schermo ritarda la risposta dal primo avvistamento');
  const alto=scena(dir,human,{schermato:true,alto:true});alto.aggiorna(0);
  assert.equal(alto.aggiorna(1/60).inAttesaLettura,undefined,'sopra la testa si vede con identiche distanze2D');

  // La deviazione non conserva il bersaglio né il tempo di acquisizione.
  a.ball.revisioneTiro++;const primaDevia=a.aggiorna(.4);
  assert.equal(primaDevia.inAttesaLettura,true);assert.equal(primaDevia.bersaglio,null);
  const dopoDevia=a.aggiorna(.4+1/60);
  assert.equal(dopoDevia.revisione,2);assert.ok(dopoDevia.voloInizio+dopoDevia.reazione>.4+PARATA_PORTIERE.reazioneMin);
  casi++;
}

// Stessa risposta motoria netta a30/60/120Hz: acquisizione dentro la reazione.
const risposte=[];
for(const fps of [30,60,120]){
  const s=scena();let t=s.aggiorna(0,1/fps);
  for(let i=1;t.inAttesaLettura;i++)t=s.aggiorna(i/fps,1/fps);
  risposte.push(t.voloInizio+t.reazione);
}
vicino(risposte[0],risposte[1],'reazione30/60Hz');vicino(risposte[1],risposte[2],'reazione60/120Hz');

// La sagoma passiva resta un ostacolo con un tiro nello stesso passo; lati
// liberi e palla alta restano liberi, senza una parata assegnata dall’attesa.
for(const dir of [1,-1]){
  const s=scena(dir),t=s.aggiorna(0),x=s.gk.x;
  const prova=(y,z)=>contattoPortiere([x-dir*.6,y,z],[x+dir*.6,y,z],.1106,t.sfere,t.sfere);
  assert.ok(prova(.4,0),'il tiro incontra la testa/corpo passivi');
  assert.equal(prova(.4,1.3),null);assert.equal(prova(1.3,0),null);
  s.ball.flightT=.4;avanzaTentativoPortiere(t,s.gk,s.ball,.4+1/60);finite(t);
  concludiTentativoPortiere(t,.4+1/60);avanzaTentativoPortiere(t,s.gk,s.ball,.5);finite(t);
}

// Stato puro, medesima geometria anche se cambiano rig/qualità e profilo estetico.
const s=scena(1,true,{schermato:true}),prima=Object.freeze({...s.ball});
s.gk.tentativoPortiere=creaAttesaPortiere(s.gk,prima,{time:0});
const osservata=osservaPallaPortiere(s.gk,prima,s.allPlayers,null,10);
assert.equal(osservata.prima,null);
const geo=sagomaOcclusione(s.schermo,10);
s.schermo.J={head:[999,999,999]};s.schermo.rig={};s.schermo.scheda={profilo:{heightScale:7}};
assert.deepEqual(sagomaOcclusione(s.schermo,10),geo);
assert.equal(pallaVisibilePortiere(s.gk,prima,s.allPlayers,10),false);
s.schermo.excluded=true;assert.equal(pallaVisibilePortiere(s.gk,prima,s.allPlayers,10),true);
s.schermo.excluded=false;s.schermo.x=14;assert.equal(pallaVisibilePortiere(s.gk,prima,s.allPlayers,10),true,'corpo dietro agli occhi escluso');
s.schermo.x=1;assert.equal(pallaVisibilePortiere(s.gk,prima,s.allPlayers,10),true,'corpo oltre la palla escluso');

// Ripartenza/reset: corpi e revisione possono essere riutilizzati da una nuova
// partita, ma nessuna lettura della gara precedente deve arrivare al tiro.
const reset=scena();reset.aggiorna(0);reset.aggiorna(1/60);
const vecchia=reset.gk.letturaPallaPortiere;
reset.ball.tentativoPortiere=null;reset.gk.tentativoPortiere=null;
assert.equal(reset.aggiorna(0).inAttesaLettura,true,'reset con revisione/identità riutilizzate');
assert.equal(reset.gk.letturaPallaPortiere.lettura,null);
assert.equal(osservaPallaPortiere(reset.gk,{...reset.ball,flightT:1/60},reset.allPlayers,vecchia,0).lettura,null,'rollback del tempo partita invalida lo stato puro');
reset.aggiorna(1/60);reset.game.time=0;
// Un reset incompleto del chiamante con vecchio tentativo ancora attivo è
// invalidato comunque dal tempo partita che torna indietro.
const contestoReset=reset.ball.tentativoPortiere;
contestoReset.oraGioco=100;
assert.equal(reset.aggiorna(2/60).inAttesaLettura,true);

// Limite delle mani con nuovo raccordo attesa→lettura e reazione assorbita.
let massimo=0;
for(const probabilita of [0,1])for(const y of [.15,.7,1.4])for(const z of [-1.3,0,1.3]){
  const s=scena(),inizio=creaAttesaPortiere(s.gk,{flightT:0},{time:0});
  const B={x:4,y,z,vx:20,vy:0,vz:0,flightT:1/60};
  const t=creaTentativoPortiere(s.gk,B,{probabilita,caso:.5,time:1/60,precedente:inizio,osservazioneAssorbita:1/60});
  let prev=t.sfere.slice(24).map(v=>v.centro.slice());
  for(let i=1;i<=700;i++){
    B.flightT=1/60+i/1000;avanzaTentativoPortiere(t,s.gk,B,B.flightT);finite(t);
    for(let k=0;k<2;k++)massimo=Math.max(massimo,Math.hypot(...t.sfere[24+k].centro.map((v,j)=>v-prev[k][j]))*1000);
    prev=t.sfere.slice(24).map(v=>v.centro.slice());
  }
}
assert.ok(massimo<=PARATA_PORTIERE.velocitaMano,'mani oltre il limite: '+massimo);

// Regressione nel ramo reale: il sorteggio deve precedere il limite velocità.
// Tarare come riuscito e cambiare dopo t.riuscita produceva12,4008m/s nel
// raccordo da una precedente parata sul lato sinistro alla lettura errata.
const raccordo=scena(1,true,{caso:.999});
const precedente=creaTentativoPortiere(raccordo.gk,{x:4,y:.15,z:-1.3,vx:20,vy:0,vz:0,flightT:0},
  {probabilita:1,caso:0,time:0});
avanzaTentativoPortiere(precedente,raccordo.gk,{flightT:.3},.3);precedente.revisione=1;
raccordo.gk.tentativoPortiere=raccordo.ball.tentativoPortiere=precedente;
Object.assign(raccordo.ball,{x:9,y:.15,z:-1.3,flightT:.3,revisioneTiro:2,distTiro:3});
raccordo.passo(1/60);
raccordo.ball.x+=20/60;raccordo.ball.flightT+=1/60;raccordo.passo(1/60);
const fallito=raccordo.ball.tentativoPortiere;
assert.equal(fallito.riuscita,false);assert.equal(fallito.inAttesaLettura,undefined);
let primaMani=fallito.sfere.slice(24).map(v=>v.centro.slice()),maxRaccordo=0;
for(let i=1;i<=700;i++){
  raccordo.ball.flightT=fallito.voloInizio+i/1000;avanzaTentativoPortiere(fallito,raccordo.gk,raccordo.ball,fallito.timeInizio+i/1000);
  for(let k=0;k<2;k++)maxRaccordo=Math.max(maxRaccordo,Math.hypot(...fallito.sfere[24+k].centro.map((v,j)=>v-primaMani[k][j]))*1000);
  primaMani=fallito.sfere.slice(24).map(v=>v.centro.slice());
}
assert.ok(maxRaccordo<=PARATA_PORTIERE.velocitaMano,'raccordo fallito oltre il limite: '+maxRaccordo);
console.log(`PASS lettura portiere v1.06: ${casi} squadre/versi, soli campioni visibili, metadata nascosti, finte, occlusione3D, deviazione, sagoma passiva, reazione30/60/120Hz; massimo mano ${Math.max(massimo,maxRaccordo).toFixed(4)}m/s`);
