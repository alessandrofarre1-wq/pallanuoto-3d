// Regole, lanci, contatti e Rapier reali; solo disegno, cronaca e input sono sostituiti.
// Nessuna posizione/velocità viene corretta dopo il lancio delle scene touch→out.
// --regole-prima=/tmp/regole-prima.js usa lo stesso test con il sorgente precedente.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const prima=process.argv.find(a=>a.startsWith('--regole-prima='))?.slice(15),base=new URL('../src/',import.meta.url).href;
const salva=process.argv.find(a=>a.startsWith('--salva='))?.slice(8);
const originale=prima?fs.readFileSync(prima,'utf8'):null;
const stub=new Map([
  ['grafica/modello.js','export const makePlayerMesh=()=>({g:{visible:true}}),coloraGiocatore=()=>{};'],
  ['grafica/costumi.js','export const profiloCostume=()=>({});'],
  // L'hardware è sostituito: la prova del fine possesso invia leve e fronti dei tasti al controller di gioco.
  ['grafica/scena.js','export const camera=null,spawnFoam=()=>{};'],
  ['cronaca.js','export const eventi=[];export const annuncia=(tipo,testo,opzioni={})=>eventi.push({tipo,testo,...opzioni});'],
  ['input.js','export const inp={x:0,z:0},prev={},inputEpoch=0,pressed=k=>!!inp[k]&&!prev[k],released=k=>!inp[k]&&!!prev[k],rumble=()=>{},pollInput=()=>{};'],
  ['menu.js','export const endMatch=()=>{},apriMenuTempi=()=>false;'],
]);
registerHooks({load(url,context,next){
  if(url.startsWith(base)){
    const name=url.slice(base.length);
    if(stub.has(name))return {format:'module',shortCircuit:true,source:stub.get(name)};
    if(name.endsWith('.json'))return {format:'module',shortCircuit:true,source:'export default '+fs.readFileSync(new URL(url),'utf8')};
    if(prima&&name==='regole.js')return {format:'module',shortCircuit:true,source:originale};
  }
  return next(url,context);
}});
let caso=.999;
globalThis.window=globalThis;window.__rnd=()=>caso;
const S=await import('../src/stato.js'),C=await import('../src/costanti.js');
const J=await import('../src/giocatori.js'),R=await import('../src/regole.js'),F=await import('../src/fisica.js');
const T=await import('../src/tiri.js'),Q=await import('../src/schemi.js');
const ST=await import('../src/statistiche.js'),N=await import('../src/cronaca.js');
const partita=await import('../src/partita.js');
const B=S.ball,G=S.game,dt=1/60,misure=[];
function prepara(dir,side=1,idx=0){
  J.applicaSquadre('ITA','HUN');ST.azzeraStatistiche();N.eventi.length=0;caso=.999;
  const att=S.teams[idx],dif=S.other(att),p=att.players[4],gk=dif.players[0];att.dir=dir;dif.dir=-dir;
  Object.assign(G,{state:'play',time:100,possT:100,possTeam:att,shot:7,period:1,clock:180,penalty:null,
    rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,after:null,scattando:false,autoplay:false});
  S.setCtrl(gk);S.fight.active=false;
  for(const t of S.teams){
    Q.applicaSchema(t,Q.copiaSchema('arco'));Object.assign(t,{human:true,contro:null,accoppiamenti:null});
    for(const q of t.players)Object.assign(q,{x:-5*dir,z:-side*7,vx:0,vz:0,fx:q.team.dir,fz:0,
      excluded:false,uscendo:false,cut:null,act:null,charging:false,stamina:1,stunUntil:1e9,
      freeThrow:false,tentativoPortiere:null,pressatoUntil:0,fakeUntil:0,fakedUntil:0,turnedUntil:0,
      fintaFino:0,fintaLato:null,ultimaFintaT:-1e9,oriz:0,orizPrec:0,ballW:null,ballVistaW:null});
  }
  Object.assign(B,{state:'held',holder:p,x:p.x,z:p.z,y:.6,kind:null,target:null,lastTeam:att,
    afterShot:false,daTiro:false,inRete:false,inUscita:false,pickupCD:99,holdTime:.4,
    parataRegistrata:false,parataDaRegistrare:null,contattoPortiere:null,tentativoPortiere:null});
  R.giveBall(p);G.shot=side>0?7:24;
  return {att,dif,p,gk,dir,side};
}
function lancia(s,{x,y=.6,z,tx,ty=y,tz,t=.15,tiro=true}){
  const {p}=s;Object.assign(p,{x,z,fx:s.dir,fz:0,ballW:[x,y,z]});
  T.launch(p,tx,ty,tz,t,tiro?'shot':'pass',0);
  B.distTiro=Math.hypot(S.goalX(s.att)-x,z);B.tipoTiro='perimetro';B.crossZ=tz;B.shotPower=.9;
  B.pickupCD=99;
}
function passo(){G.time+=dt;F.updateBall(dt);}
function riprendi(nome,s,attesa,{angolo=false,parata=false}={}){
  assert.equal(G.state,'stop',nome+': uscita effettivamente fischiata');
  const avviso=N.eventi.findLast(e=>e.tipo==='ripresa');
  assert.equal(avviso.squadra?.idx,attesa.idx,nome+': squadra annunciata');
  assert.equal(/angolo/i.test(avviso.testo),angolo,nome+': tipo di rimessa');
  const tocco={squadra:B.toccoDifesa?.idx??null,portiere:!!B.toccoPortiere},fuori=[B.x,B.y,B.z],parataInAttesa=!!B.parataDaRegistrare;
  assert.equal(typeof G.after,'function');
  const fermo={tempo:G.time,partita:G.clock,possesso:G.shot},rimessa=G.rimessaLaterale;
  const r=rimessa?.battitore,inizio=r&&[r.x,r.z];
  // Lo stun artificiale usato per isolare il volo finisce con il fischio.
  for(const q of S.allPlayers)q.stunUntil=0;
  let attesaStop=0,massimoPasso=0,presaFisica=false,tagli=0;
  // La squadra lontana dal bordo deve nuotare per tutta la distanza.
  while(G.state==='stop'&&attesaStop++<60*45){
    const x=r?.x,z=r?.z,raccolta=rimessa?.raccolta,taglio=!!rimessa?.taglio;
    partita.update(dt);
    if(r){
      // v1.50: un solo taglio, quando chi batte viene messo nel punto di uscita; per il resto nessun salto.
      if(!taglio&&rimessa.taglio)tagli++;
      else massimoPasso=Math.max(massimoPasso,Math.hypot(x-r.x,z-r.z));
      if(!raccolta&&rimessa.raccolta)presaFisica=C.dist(r,B)<.52;
      if(G.state==='stop')assert.equal(B.holder,null,nome+': nessuna battuta prima del rientro');
    }
    if(G.state==='stop')assert.equal(G.shot,fermo.possesso,nome+': possesso fermo durante la rimessa');
  }
  assert.equal(G.state,'play',nome+': il ciclo partita esegue la ripresa '+JSON.stringify(rimessa&&[rimessa.raccolta,r?.x,r?.z,B.x,B.y,B.z,rimessa.punto]));
  assert.equal(G.time,fermo.tempo,nome+': tempo effettivo fermo');
  assert.equal(G.clock,fermo.partita,nome+': cronometro partita fermo');
  assert.equal(B.state,'held',nome+': palla assegnata alla ripresa');
  assert.equal(B.holder.team.idx,attesa.idx,nome+': possesso effettivo');
  assert.equal(G.possTeam.idx,attesa.idx,nome+': squadra in possesso aggiornata');
  assert.equal(G.shot,attesa===s.att?C.SHOT_RESET:C.SHOT_CLOCK,nome+': 18/28 secondi');
  assert.equal(!!B.holder.freeThrow,!angolo&&Math.abs(fuori[2])>C.HW,nome+': laterale è tiro libero');
  if(r){
    // v1.50 (Ale): chi batte è messo nel punto di uscita (il portiere resta dietro) e la panchina gli passa la palla. Prima nuotava
    // fino alla palla e tornava alla corda, con un tempo almeno pari alla distanza / 4 m/s.
    assert.ok(presaFisica&&tagli===1&&massimoPasso<.09,nome+': palla della panchina presa in mano, un solo taglio '+JSON.stringify([tagli,massimoPasso]));
    if(r.isGK)assert.ok((r.x-rimessa.punto.x)*r.team.dir<=0&&r.x===inizio[0]&&r.z===inizio[1],nome+': il portiere batte da dove si trova, dietro il punto');
    else assert.ok(Math.hypot(r.x-rimessa.punto.x,r.z-rimessa.punto.z)<.25&&Math.abs(r.z)<C.HW,nome+': battuta dal punto di uscita');
    assert.ok(attesaStop*dt<1.6,nome+': ripresa rapida '+(attesaStop*dt).toFixed(2)+' s');
    assert.equal(r.team.contro,null,nome+': nessuna controfuga assegnata dalla battuta');
  }
  assert.equal(ST.stat.squadre[s.dif.idx].parate,parata?1:0,nome+': tabellino parate');
  assert.equal(ST.stat.squadre[s.att.idx].gol,0,nome+': nessun gol inventato');
  const parate=N.eventi.filter(e=>e.testo==='Parata!');
  assert.equal(parate.length,parata?1:0,nome+': avviso coerente con il tabellino');
  if(parata){
    assert.equal(parate[0].p,s.gk,nome+': autore della deviazione');
    assert.ok(N.eventi.indexOf(parate[0])<N.eventi.indexOf(avviso),nome+': esito prima della rimessa');
  }
  assert.ok(!B.toccoDifesa&&!B.toccoPortiere,nome+': la nuova presa pulisce i tocchi precedenti');
  misure.push({nome,attesaStop,massimoPasso,presaFisica,tocco,fuori,possesso:attesa.idx,secondiPrima:fermo.possesso,secondi:G.shot,parata,parataInAttesa});
}
// WA 18/02/2026: 12.3.1/12.3.1.1 (lato), 13.1.2.2.3/14.1.1 (fondo),
// 9.8.3.2 e 9.10.3.2 (28/18 secondi). Il muro su tiro lascia la palla alla difesa.
for(const idx of [0,1])for(const dir of [1,-1])for(const side of [1,-1])for(const [tocco,offLaterale] of [['portiere',.12],['portiere',.28],['muro',.12],['nessuno',0]]){
  for(const bordo of ['laterale','fondo']){
    if(tocco==='portiere'&&offLaterale===.28&&bordo==='fondo')continue;
    const s=prepara(dir,side,idx),{att,dif}=s,nome=`${tocco}-${bordo}-squadra${idx}-${dir}-${side}-${offLaterale}`;
    const gz=(bordo==='laterale'?9.4:2.4)*side,gx=(bordo==='laterale'?9:11.8)*dir;
    const scala=tocco==='portiere'?C.VIS/1.45:1;
    const off=(bordo==='laterale'?offLaterale:.28)*side*scala,q=tocco==='portiere'?s.gk:dif.players[2];
    if(tocco!=='nessuno')Object.assign(q,{x:gx,z:gz,stunUntil:0,fx:-dir,fz:0});
    if(tocco!=='portiere')s.gk.uscendo=true;
    if(tocco==='muro')caso=0;
    if(tocco==='nessuno'&&bordo==='laterale')lancia(s,{x:5*dir,z:9.6*side,tx:5*dir,tz:11*side,t:.1});
    // v1.60: la testa del portiere è più avanti e 0,6 la prende in pieno; a 0,5 il petto devia la palla fuori, come prima
    else { const y=(tocco==='portiere'&&bordo==='laterale'?.5:.6)*scala; lancia(s,{x:gx-3*dir,y,z:gz+off,tx:gx,ty:y,tz:gz+off}); }
    assert.ok(!B.toccoDifesa&&!B.toccoPortiere,nome+': lancio pulito');
    let contatto=null;
    for(let i=0;i<150&&G.state==='play'&&B.state!=='held';i++){
      const prima=[B.vx,B.vy,B.vz];passo();
      if(!contatto&&B.toccoDifesa){
        contatto={frame:i+1,punto:[B.x,B.y,B.z],prima,dopo:[B.vx,B.vy,B.vz]};
        if(tocco==='portiere'){
          assert.ok(B.parataDaRegistrare,nome+': deviazione ancora viva');
          assert.equal(N.eventi.some(e=>e.testo==='Parata!'),false,nome+': nessun annuncio al contatto');
        }
      }
    }
    assert.equal(!!contatto,tocco!=='nessuno',nome+': tocco prodotto dalla fisica '+JSON.stringify({scala:C.VIS,quota:B.y,palla:[B.x,B.z],portiere:[s.gk.x,s.gk.z]}));
    if(contatto){
      assert.equal(B.toccoDifesa.idx,dif.idx,nome+': ultimo tocco difensivo');
      assert.equal(B.toccoPortiere,tocco==='portiere',nome+': identità del difensore');
      assert.ok(Math.hypot(...contatto.dopo.map((v,i)=>v-contatto.prima[i]))>1,nome+': deviazione effettiva');
    }
    assert.equal(B.lastTeam.idx,att.idx,nome+': lastTeam conserva chi ha lanciato');
    assert.equal(B.contattoPortiere!==null,tocco==='portiere',nome+': nessuna parata inventata');
    assert.ok(bordo==='laterale'?Math.abs(B.z)>C.HW+.2:Math.abs(B.x)>C.HL,nome+': attraversa il bordo richiesto');
    assert.equal(B.parataDaRegistrare,null,nome+': esito chiuso all’uscita fisica, anche sul laterale');
    riprendi(nome,s,tocco==='portiere'?att:dif,{angolo:tocco==='portiere'&&bordo==='fondo',parata:tocco==='portiere'});
    misure.at(-1).contatto=contatto;
  }
}
// La stessa pipeline per una deviazione in rete, una presa pulita e una seconda conclusione.
for(const dir of [1,-1])for(const esito of ['gol','presa','secondo tiro']){
  const s=prepara(dir),{att,dif,gk}=s,r=att.players[2],presa=esito==='presa';
  const prima=att.score,gx=dir*(esito==='gol'?12.34:11.85);
  Object.assign(gk,{x:gx,z:0,stunUntil:0,fx:-dir,fz:0});
  if(esito==='secondo tiro')Object.assign(r,{x:11.1*dir,z:0,stunUntil:0});
  const z=dir*(presa?.78:esito==='gol'?.35:0);      // v1.60: petto più avanti, a 0,18 la respinge; a 0,35 la devia in rete
  lancia(s,{x:gx-3*dir,z,y:presa?.16:esito==='gol'?.35:.45,tx:gx,tz:z,t:presa?.24:.15});
  caso=presa?0:.999;
  let toccata=false;
  for(let i=0;i<120&&G.state==='play'&&B.state!=='held';i++){
    passo();
    if(B.contattoPortiere&&!toccata){
      toccata=true;
      assert.equal(B.state==='held',presa,esito+': presa o deviazione al contatto');
      assert.equal(N.eventi.some(e=>e.testo==='Parata!'),presa,esito+': avviso immediato solo sulla presa');
    }
  }
  assert.ok(toccata,esito+': contatto prodotto dalla fisica');
  assert.equal(att.score-prima,esito==='gol'?1:0,esito+': esito del primo tiro');
  if(presa)assert.equal(B.holder,gk);
  if(esito==='secondo tiro'){
    assert.equal(B.holder,r,'ripresa effettiva da parte dell’attacco');
    assert.equal(N.eventi.filter(e=>e.testo==='Parata!').length,1,'la seconda conclusione parte dopo la prima parata');
    gk.uscendo=true;
    lancia({...s,p:r},{x:r.x,y:.45,z:r.z,tx:12.75*dir,ty:.45,tz:.75*dir,t:.12});
    for(let i=0;i<60&&G.state==='play';i++)passo();
    assert.equal(att.score-prima,1,'gol sul secondo tiro');
  }
  assert.equal(B.parataDaRegistrare,null,esito+': nessun esito pendente');
  assert.equal(N.eventi.filter(e=>e.testo==='Parata!').length,esito==='gol'?0:1,esito+': avvisi univoci');
  assert.equal(ST.stat.squadre[dif.idx].parate,esito==='gol'?0:1,esito+': statistica coerente con gli avvisi');
}
if(salva)fs.writeFileSync(salva,JSON.stringify(misure,null,2)+'\n');
console.log(`PASS rimesse v0.72: ${misure.length} voli reali e riprese, due squadre/versi/lati, possesso18/28s e parate una sola volta; 6 esiti presa/deviazione-gol/secondo tiro`);


// Il tiro esce vicino alla metà vasca; prima del taglio il comando manuale continua a muovere il battitore, poi (v1.50) lo si
// mette sul punto di uscita e la panchina gli passa la palla, mentre passaggio e conto dei 28 s aspettano l'arrivo.
for(const side of [-1,1]){
  const {att,dif,p}=prepara(1,side);
  for(const q of S.allPlayers)q.stunUntil=0;
  Object.assign(p,{x:0,z:side*8.5});
  const riceve=dif.players[2];Object.assign(riceve,{x:-3,z:side*2});S.setCtrl(riceve);
  lancia({p,att,dir:1},{x:0,z:side*9.5,tx:0,tz:side*10.8,t:.12});
  for(let i=0;i<60&&G.state==='play';i++)passo();
  const rimessa=G.rimessaLaterale;
  assert.equal(rimessa.battitore,riceve);assert.ok(Math.abs(rimessa.punto.x)<.1);
  const {inp}=await import('../src/input.js');inp.x=-1;
  for(let i=0;i<30;i++)partita.update(dt);
  assert.ok(riceve.x<-3.05&&!B.holder,'la levetta prevale sulla raccolta assistita');
  inp.x=0;let passi=0;
  while(G.state==='stop'&&passi++<60*20)partita.update(dt);
  assert.equal(B.holder,riceve);assert.equal(riceve.freeThrow,true);
  assert.ok(C.dist(riceve,rimessa.punto)<.25&&Math.abs(riceve.z)<C.HW,'batte dal punto di uscita il tiro libero');
}

// v1.50: la palla ferma oltre la corda non si va a prendere. Chi batte è messo sul punto di uscita e la panchina gli passa la
// palla dal bordo vicino (prima il nuotatore superava la corda, la prendeva e rientrava).
{
  const {att,dif}=prepara(-1,-1);
  for(const q of S.allPlayers)q.stunUntil=0;
  Object.assign(B,{lastTeam:att,holder:null,state:'free',inRete:false,x:0,z:-11.8,y:.08,
    vx:0,vy:0,vz:0,toccoDifesa:null,toccoPortiere:false});
  const p=dif.players[3];Object.assign(p,{x:1.5,z:-8.8});
  R.sideOut();const rimessa=G.rimessaLaterale;
  assert.equal(rimessa.battitore,p);
  let oltre=false,partenza=null;
  for(let i=0;i<1000&&G.state==='stop';i++){
    partita.update(dt);
    oltre||=p.z<-C.HW;
    if(rimessa.taglio&&!partenza)partenza=[B.x,B.y,B.z];
  }
  assert.ok(!oltre,'nessuno supera la corda per riprendere la palla');
  assert.ok(partenza&&partenza[2]<-12.5&&partenza[1]>.8,'la palla parte dal bordo asciutto, dalle mani della panchina '+JSON.stringify(partenza));
  assert.equal(B.holder,p);assert.ok(C.dist(rimessa.punto,p)<.25);assert.equal(p.freeThrow,true);
}
// Palla fuori vicino alla propria porta: batte il portiere, che è dietro il punto, e la palla gli arriva da dietro la porta.
for(const dir of [-1,1]){
  const {att,dif}=prepara(dir,1);
  for(const q of S.allPlayers)q.stunUntil=0;
  const gk=dif.players[0],porta=S.ownGoalX(dif);
  Object.assign(gk,{x:porta+dif.dir*.7,z:0});
  for(const q of dif.players)if(!q.isGK)Object.assign(q,{x:porta+dif.dir*14,z:-4});
  Object.assign(B,{lastTeam:att,holder:null,state:'free',inRete:false,x:porta+dif.dir*1.5,z:10.6,y:.08,
    vx:0,vy:0,vz:0,toccoDifesa:null,toccoPortiere:false});
  R.sideOut();const rimessa=G.rimessaLaterale;
  assert.equal(rimessa.battitore,gk,'batte il portiere, il più vicino dietro il punto');
  let partenza=null;
  for(let i=0;i<1000&&G.state==='stop';i++){partita.update(dt);if(rimessa.taglio&&!partenza)partenza=[B.x,B.y,B.z];}
  assert.ok(partenza&&Math.abs(partenza[0])>15,'palla dal bordo dietro la porta '+JSON.stringify(partenza));
  assert.equal(B.holder,gk);assert.equal(gk.freeThrow,true);
  assert.ok(Math.abs(gk.x-(porta+dif.dir*.7))<.1,'il portiere resta in porta');
  // Davanti al punto il portiere non può battere: tocca al compagno più vicino.
  const q={...prepara(dir,1)};for(const x of S.allPlayers)x.stunUntil=0;
  const gk2=q.dif.players[0];Object.assign(gk2,{x:S.ownGoalX(q.dif)+q.dif.dir*6,z:8});
  for(const x of q.dif.players)if(!x.isGK)Object.assign(x,{x:S.ownGoalX(q.dif)+q.dif.dir*12,z:-4});
  Object.assign(B,{lastTeam:q.att,holder:null,state:'free',inRete:false,x:S.ownGoalX(q.dif)+q.dif.dir*3,z:10.6,y:.08,
    vx:0,vy:0,vz:0,toccoDifesa:null,toccoPortiere:false});
  R.sideOut();
  assert.notEqual(G.rimessaLaterale.battitore,gk2,'il portiere davanti al punto non batte');
}
console.log('PASS laterale a metà campo con levetta sui due lati, palla oltre la corda e portiere dietro il punto');

// Seme 6 ITA–HUN: una respinta lunga esce dalla corda e poi sorvola
// la parete di fondo, alta 5 m. Nella verifica comandi:1 un tiro lungo
// sorvola invece la parete laterale. v1.50: dopo il taglio la palla arriva dalla panchina al battitore sul punto di uscita.
for(const lato of [-1,1])for(const parete of ['laterale','fondo']){
  const {att,dif}=prepara(1,lato);
  for(const p of S.allPlayers)p.stunUntil=0;
  Object.assign(B,{lastTeam:att,holder:null,state:'flight',kind:'rebound',inRete:false,x:10,y:6,z:lato*10.15,
    vx:parete==='fondo'?20:3,vy:1,vz:lato*(parete==='fondo'?3:20),daTiro:true,toccoDifesa:null,toccoPortiere:false});
  const p=dif.players[5];Object.assign(p,{x:6,z:lato*7});
  R.sideOut();const r=G.rimessaLaterale,tempo=G.clock,possesso=G.shot;
  assert.equal(p,r.battitore);
  let bordovisto=false,arco=false,presa=false,massimoPasso=0,tagli=0;
  for(let i=0;i<1200&&G.state==='stop';i++){
    const [x,y,z]=[B.x,B.y,B.z],px=p.x,pz=p.z,eraRaccolta=r.raccolta,taglio=!!r.taglio;
    partita.update(dt);
    const ora=!taglio&&!!r.taglio;tagli+=ora;
    if(G.state==='stop'){
      assert.equal(G.clock,tempo);assert.equal(G.shot,possesso);assert.equal(B.holder,null);
      if(!ora)massimoPasso=Math.max(massimoPasso,Math.hypot(B.x-x,B.y-y,B.z-z));
    }
    assert.ok((ora||Math.hypot(p.x-px,p.z-pz)<.09)&&Math.abs(p.x)<15&&Math.abs(p.z)<12.5);
    bordovisto||=!!r.bordo;
    arco||=!!r.taglio&&B.y>.95;
    if(!eraRaccolta&&r.raccolta)presa=C.dist(p,B)<.52&&Math.abs(B.x)<15&&Math.abs(B.z)<12.5;
  }
  assert.ok(bordovisto&&arco&&presa&&tagli===1&&massimoPasso<.42,'caduta sul lato asciutto, passaggio della panchina visibile, presa in acqua senza altri salti '+JSON.stringify([bordovisto,arco,presa,tagli,massimoPasso]));
  assert.equal(G.state,'play');assert.equal(B.holder,p);assert.equal(G.possTeam,dif);
  assert.equal(G.shot,C.SHOT_CLOCK);assert.ok(C.dist(p,r.punto)<.25);
}
console.log('PASS palla sul bordo asciutto: quattro voli alti oltre parete laterale e di fondo, passaggio della panchina e battuta dalla corda');

// Il vecchio attackTarget proiettava i posti sul punto pre-timeout della palla,
// anche quando la ripresa era affidata al portiere a metà campo.
for(const dir of [-1,1])for(const idx of [0,1])for(const sup of [false,true]){
  const {att,dif,p,gk}=prepara(dir,1,idx);
  G.autoplay=true;att.timeouts=2;att.human=dif.human=true;
  const ultima=dif.players[3];
  if(sup)Object.assign(ultima,{excluded:true,x:0,z:-C.HW-1,alPozzetto:true,exclUntil:G.time+10});
  R.giveBall(p); B.x=p.x=-dir*(C.HL-1); B.z=p.z=-6;
  const tempo=G.clock,shot=G.shot;
  assert.equal(R.timeout(att),true);
  for(let i=0;i<200&&G.state==='stop';i++)partita.update(dt);
  assert.equal(G.state,'play');assert.equal(G.clock,tempo);assert.equal(G.shot,shot);
  assert.equal(B.holder,att.players[0]);assert.equal(B.x,B.holder.x);assert.ok(B.x*dir<0&&Math.abs(B.x)<.5);
  for(const q of [...att.players,...dif.players]){
    if(q.excluded||q.isGK)continue;
    assert.ok(q.x*dir>1,`time-out, atleta ${q.num} nella metà d’attacco con verso ${dir}`);
  }
  assert.ok(Math.abs(S.ownGoalX(dif)-gk.x)<1);
  if(sup)assert.ok(ultima.excluded&&ultima.z===-C.HW-1);
}
for(const dir of [-1,1]){
  const {att,dif,p}=prepara(dir);
  G.autoplay=true;att.timeouts=2;const gk=att.players[0];
  Object.assign(gk,{excluded:true,alPozzetto:true,exclUntil:G.time+9,x:-dir*13,z:-11});
  G.possTeam=att;R.giveBall(p); B.x=p.x=-dir*(C.HL-1);
  assert.ok(R.timeout(att));
  while(G.state==='stop')partita.update(dt);
  assert.ok(gk.excluded&&gk.z===-11&&B.holder!==gk&&B.holder.team===att&&Math.abs(B.holder.x)<.5);
  for(const a of att.players)if(!a.excluded&&a!==B.holder)assert.ok(a.x*dir>1);
  for(const d of dif.players)assert.ok(d.x*dir>0);
}
console.log('PASS 10 time-out, due squadre e due versi, parità, superiorità e portiere espulso');

if(!prima){
  const {provaControfalli}=await import('./controfallo-v143.mjs');
  provaControfalli(prepara,valore=>{caso=valore;});
  const {provaFinePossesso}=await import('./fine-possesso-v143.mjs');
  provaFinePossesso(prepara,valore=>{caso=valore;});
}
