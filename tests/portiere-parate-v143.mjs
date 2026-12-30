// Tiri appaiati per misurare le scelte del portiere. Il lancio, la lettura
// della palla e lo sweep dei corpi sono quelli di partita; i bersagli sono fissati.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerHooks } from 'node:module';
import { avviaMotoreNode } from './motore-node.mjs';

const opzione = k => process.argv.find(a => a.startsWith('--'+k+'='))?.slice(k.length+3);
const prima = opzione('prima'), salva = opzione('salva');
avviaMotoreNode(prima ? Object.fromEntries(['giocatori.js','regole.js','partita.js','ia.js','taratura.js','fisica.js','parata-portiere.js','decisione-parata.js','lettura-portiere.js','rigore-arcade.js'].map(n=>[n,join(prima,n)])) : {});
// La periferica invia il fronte al medesimo controller arcade usato in partita.
registerHooks({load(url,c,next){
  if(url.endsWith('/src/input.js'))return {format:'module',shortCircuit:true,
    source:'export const inp={x:0,z:0},prev={},inputEpoch=0,pressed=k=>inp[k]&&!prev[k],released=k=>!inp[k]&&prev[k],rumble=()=>{},pollInput=()=>{};'};
  // Sonda passiva: conserva la frazione di tick dell'urto prima che il motore
  // applichi la respinta. Il risultato dello sweep fisico è restituito intatto.
  if(url.endsWith('/src/contatto-portiere.js'))return {format:'module',shortCircuit:true,
    source:`import {contattoPortiere as sweep} from './contatto-portiere.js?originale';
      export function contattoPortiere(...args){
        const hit=sweep(...args);
        if(hit)globalThis.osservaContatto(hit,...args.slice(2));
        return hit;
      }`};
  return next(url,c);
}});
globalThis.window=globalThis;
let seme=1;
window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,fight,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {azzeraStatistiche}=await import('../src/statistiche.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall,setupPenalty}=await import('../src/regole.js');
const {launch}=await import('../src/tiri.js');
const {updateBall,tuffaPortiere}=await import('../src/fisica.js');
const {inp,prev}=await import('../src/input.js');
const {rigoreArcade,seguiArcade}=await import('../src/rigore-arcade.js');
const {RIGORE_ARCADE}=await import('../src/taratura.js');
const {update}=await import('../src/partita.js');
const {gkTarget}=await import('../src/ia.js');
const {profiloTraiettoria}=await import('../src/profili-traiettorie.js');
const {RAGGIO}=await import('../src/palla.js');
const dt=1/60;
let maniAllUrto=[];
globalThis.osservaContatto=(hit,raggio,prima,dopo)=>{
  maniAllUrto=[24,25].filter(j=>{
    const a=prima[j],b=dopo[j];
    const centro=a.centro.map((v,k)=>v+(b.centro[k]-v)*hit.t);
    const r=a.raggio+(b.raggio-a.raggio)*hit.t;
    return Math.hypot(...centro.map((v,k)=>v-hit.punto[k]))<=r+raggio+1e-6;
  });
};

applicaSquadre('ITA','HUN');
function prepara(dir,{z=0,y=.65,dist=6.5,vel=13,anticipo=null,avanza=.7,semeTiro=1,uscita=0,rimbalzo=false,portiereFuori=false,altezza=.75,stamina=1,deriva=0,fintato=false,miraZ=z}={}){
  const [att,dif]=teams,p=att.players[4],gk=dif.players[0];att.dir=dir;dif.dir=-dir;
  azzeraStatistiche();seme=semeTiro;fight.active=false;
  Object.assign(G,{state:'play',time:100,period:1,clock:180,shot:20,after:null,penalty:null,rigoriFinali:null,
    arcade:null,possTeam:att,possT:98,autoplay:false,scattando:false,fermoFallo:null,rigoreDifferito:null});
  for(const t of teams){
    applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,score:0,contro:null,occupantiAttacco:null});
    for(const q of t.players)Object.assign(q,{x:-8*dir,z:(t===att?1:-1)*8,vx:0,vz:0,fx:t.dir,fz:0,
      stamina:1,excluded:false,uscendo:false,stunUntil:0,charging:false,act:null,freeThrow:false,ballW:null,
      fakedUntil:0,fintaFino:0,fintaLato:null,ultimaFintaT:-999,tentativoPortiere:null,tuffoArcade:null,portiereManuale:false,letturaPallaPortiere:null});
  }
  const gx=goalX(att);let gkx=gx-dir*avanza;
  Object.assign(gk,{x:gkx,z:0,stamina,vz:deriva,fakedUntil:fintato?G.time+1:0,fintaParata:.35});
  Object.assign(p,{x:gx-dir*dist,z:0,perno:false,tackleCD:99,decideT:99,reazioneT:99});
  Object.assign(B,{state:'held',holder:p,afterShot:false,daTiro:false,inUscita:false,inRete:false,x:p.x,y:.75,z:0,
    tentativoPortiere:null,contattoPortiere:null,costoTentativoPortiere:false,toccoPortiere:false,parataRegistrata:false,parataDaRegistrare:null,
    rigore:false,skipped:false,skip:false,toccoDifesa:null,rimbalzoOsservato:null,deviataInPorta:false});
  giveBall(p);setCtrl(null);
  // L'uscita inizia sul portatore: il portiere può avanzare soltanto per i
  // metri percorsi dal vero movimento di partita prima del rilascio.
  if(uscita){
    att.human=true;setCtrl(p);
    for(let i=0;i<Math.round(uscita/dt);i++)update(dt);
    assert.ok(B.holder===p,'il giocatore conserva palla durante l’uscita');
    gkx=gk.x;
  }
  let primoTuffo=null,ricaduta=null,maxUscitaDallaLinea=0;
  if(anticipo!==null){
    dif.human=true;setupPenalty(att,p);gkx=gk.x;
    Object.assign(inp,{x:0,z:0,schermoX:0,schermoY:0,shoot:false});Object.assign(prev,inp);
    assert.ok(rigoreArcade(p));
    // v2.29: la palla parte a fine movimento, con le gambe del portiere al massimo (prima la spinta era sempre uguale)
    Object.assign(G.arcade,{mira:{y,z:miraZ*dir},inizio:true,tenuto:RIGORE_ARCADE.culmine+RIGORE_ARCADE.salita,via:RIGORE_ARCADE.culmine});
    if(anticipo>0){
      // Sonda fisica del portiere CPU che può anticipare: la partenza in
      // ricaduta usa il medesimo gesto, indipendentemente dai comandi umani.
      tuffaPortiere(gk,[gk.x-dir*.35,y,miraZ*dir],{dueMani:true});
      primoTuffo=gk.tuffoArcade;
      for(let i=0;i<Math.round(anticipo/dt);i++){
        G.time+=dt;updateBall(dt);
        maxUscitaDallaLinea=Math.max(maxUscitaDallaLinea,Math.abs(gk.x-gx));
        if(gk.tentativoPortiere?.ricaduta)ricaduta=gk.tentativoPortiere;
      }
    }
  }
  const partenza=[p.x,altezza,p.z]; p.ballW=partenza;
  const arrivo=[gkx-dir*.33,y,z*dir];
  let volo=Math.abs(arrivo[0]-p.x)/vel,giri=0;
  if(rimbalzo){
    const tr=profiloTraiettoria({x:p.x,y:altezza,z:p.z,gx,ay:RAGGIO-.02,az:z*dir,velocita:vel,rimbalzo:true,gkX:gkx});
    assert.ok(tr.rimbalzo,'la distanza consente il vero profilo a rimbalzo');
    arrivo.splice(0,3,tr.tx,tr.ty,tr.tz);volo=tr.t;giri=tr.giri;
  }
  launch(p,...arrivo,volo,'shot',giri);
  if(portiereFuori)gk.z=4;
  Object.assign(B,{distTiro:dist,tipoTiro:'perimetro',crossZ:z*dir,shotPower:.73,angoloTiro:1,marcato:0,gkZ0:0,gkVz0:deriva,gkFuoriPosto:0,sorpresa:0,lob:false,rimbalzo:!!rimbalzo});
  if(anticipo===0){
    assert.equal(G.arcade.tuffoT,null,'scegliere il punto non anticipa la spinta');
    seguiArcade();primoTuffo=gk.tuffoArcade;
    assert.equal(G.arcade.tuffoT,G.arcade.lancioT,'la spinta segue il distacco');
  }
  return {att,gk,primoTuffo,ricaduta,xGK:gkx,zRilascio:gk.z,maxUscitaDallaLinea};
}
function tiro(dir,opts){
  const s=prepara(dir,opts),{gk}=s;
  let campioniRicaduta=0,spintaSecondaria=0;
  let tuffo=null, maniNelContatto=0,esito='in volo', rimbalzo=null,salito=false,tempo=0;
  for(let i=0;i<120;i++){
    if(opts.anticipo<0&&opts.anticipo!=null&&!s.primoTuffo&&i*dt>=-opts.anticipo){tuffaPortiere(gk,[gk.x-dir*.35,opts.y,(opts.miraZ??opts.z)*dir],{dueMani:true});s.primoTuffo=gk.tuffoArcade;}
    if(opts.rimbalzo&&!opts.portiereFuori){ update(dt); } else { G.time+=dt;updateBall(dt); }
    tempo=(i+1)*dt;
    if(!rimbalzo&&B.skipped){rimbalzo={t:(i+1)*dt,punto:[B.x,B.y,B.z]};}
    if(rimbalzo&&B.vy>.1)salito=true;
    const t=gk.tentativoPortiere;
    if(t?.ricaduta){
      s.ricaduta=t;
      if(B.state==='flight'&&B.kind==='shot'&&t.attiva&&t===B.tentativoPortiere&&t.fine===undefined){
        const obiettivo=gkTarget(gk);
        campioniRicaduta++;
        spintaSecondaria=Math.max(spintaSecondaria,Math.hypot(obiettivo.x-gk.x,obiettivo.z-gk.z));
      }
    }
    if(t&& !t.inAttesaLettura&&t.giunti&&t.bersaglio) tuffo=t;
    const h=B.contattoPortiere;
    if(h){
      maniNelContatto=maniAllUrto.length;
      esito=B.holder===gk?'presa':'respinta';break;
    }
    if(s.att.score||B.inRete){esito='gol';break;}
    if(B.state==='free'||G.state!=='play'){esito=B.state;break;}
  }
  const t0=s.primoTuffo||tuffo;
  return {dir,anticipo:opts.anticipo??null,tempo,inizioGK:s.xGK,xGK:gk.x,bersaglio:[opts.z,opts.y],esito,maniNelContatto,doppiaRegistrata:!!B.contattoPortiere?.dueMani,campioniRicaduta,spintaSecondaria,zRilascio:s.zRilascio,maxUscitaDallaLinea:s.maxUscitaDallaLinea,parte:B.contattoPortiere?.parte||null,
    ricaduta:s.ricaduta?{gesto:s.ricaduta.gesto,dueMani:s.ricaduta.dueMani}:null,testaY:tuffo?.sfere[3].centro[1]??null,maniFisiche:B.contattoPortiere?maniAllUrto:[],scelta:t0?.gesto||null,lato:t0?.latoMano||null,dueMani:!!t0?.dueMani,
    fuori:Math.abs(goalX(s.att)-gk.x),apertura:tuffo?.aperturaUscita||0,rimbalzo,salito,
    condizione:opts,riuscita:tuffo?.riuscita,progresso:tuffo?.progresso,punto:B.contattoPortiere?.punto||null};
}

const dati=[];
for(const dir of [-1,1])for(const z of [-1.04,0,1.04])for(const y of [.18,.74]){
  for(let n=0;n<16;n++) dati.push(tiro(dir,{z,y,semeTiro:Math.imul(911+n,0x9e3779b1)>>>0}));
}
const contatti=dati.filter(c=>c.parte);
const conteggi=[0,1,2].map(n=>contatti.filter(c=>c.maniNelContatto===n).length);
console.log(`Portiere CPU: ${dati.length} tiri, ${contatti.length} contatti. Al primo impatto: ${conteggi[0]} solo corpo/braccio, ${conteggi[1]} un palmo, ${conteggi[2]} due palmi.`);

const speciali=[];
for(const dir of [-1,1]){
 for(const z of [-1.04,0,1.04])for(const y of [.18,.74])speciali.push(tiro(dir,{z,y,anticipo:0,dist:5,vel:17.5}));
 for(const anticipo of [-.65,-.18])speciali.push(tiro(dir,{dist:5,vel:17.5,z:1.04,y:.74,anticipo}));
 for(const anticipo of [0,.88])speciali.push(tiro(dir,{dist:5,vel:17.5,z:1.04,miraZ:-1.04,y:.74,anticipo}));
 for(let n=911;n<927;n++)speciali.push(tiro(dir,{dist:5,vel:17.5,z:0,y:.74,anticipo:0,semeTiro:Math.imul(n,0x9e3779b1)>>>0}));
 speciali.push(tiro(dir,{z:.82,y:.34}));
 for(const condizione of [{},{stamina:.2},{deriva:2.1},{fintato:true}])speciali.push(tiro(dir,{z:0,y:.48,semeTiro:Math.imul(913,0x9e3779b1)>>>0,...condizione}));
 for(const y of [.86,1.02,1.9])speciali.push(tiro(dir,{z:0,y}));
 for(const z of [0,.48,2.85]) for(const u of [0,1.4]){
   speciali.push(tiro(dir,{dist:7.3,z,y:.2,rimbalzo:true,uscita:u,vel:14.5}));
 }
 speciali.push(tiro(dir,{dist:7.3,z:0,y:.2,rimbalzo:true,uscita:1.4,vel:14.5,portiereFuori:true}));
}
if(salva)writeFileSync(salva,JSON.stringify({dati,speciali}));
// Il confronto storico restituisce le stesse misure. Le garanzie sul nuovo
// repertorio di parate si applicano alla versione candidata.
if(!prima){
  for(const dir of [-1,1]){
    const prove=speciali.filter(c=>c.dir===dir);
    const settore=(q,z,y)=>q.bersaglio[0]===z&&q.bersaglio[1]===y;
    const angoli=dati.filter(q=>q.dir===dir&&q.bersaglio[0]!==0);
    for(const z of [-1.04,1.04])for(const y of [.18,.74]){
      const parate=angoli.filter(q=>settore(q,z,y)&&q.parte);
      assert.ok(parate.length>0&&parate.length<16,'lo stesso angolo può essere raggiunto o superare il portiere');
      const mano=z<0?24:25;
      for(const q of parate){
        assert.equal(q.scelta,y<.3?'basso':'alto');
        assert.equal(q.lato,z<0?1:-1);
        assert.equal(q.dueMani,false);
        assert.deepEqual(q.maniFisiche,[mano],'la mano anatomica giusta incontra la palla');
      }
      const manuale=prove.find(q=>settore(q,z,y)&&q.anticipo===0&&q.condizione.miraZ===undefined);
      assert.equal(Math.abs(manuale.inizioGK),Math.abs(goalX(teams[0])),'il centro del portiere parte sulla linea nel vero rigore');
      assert.deepEqual(manuale.maniFisiche,[mano],'il portiere può raggiungere ognuno dei quattro angoli');
      assert.equal(manuale.dueMani,false);
    }
    const centrali=dati.filter(q=>q.dir===dir&&q.bersaglio[0]===0);
    assert.ok(centrali.some(q=>q.dueMani&&q.maniNelContatto===2));
    assert.ok(centrali.some(q=>!q.dueMani&&q.parte),'anche al centro ci sono alternative reali');
    for(const q of [...centrali,...prove].filter(q=>q.esito==='presa')){
      assert.equal(q.doppiaRegistrata,q.dueMani&&q.maniNelContatto===2,'la presa registrata corrisponde al contatto dei due palmi nello stesso istante');
    }
    const centraliArcade=prove.filter(q=>settore(q,0,.74)&&q.anticipo===0);
    assert.ok(centraliArcade.some(q=>q.dueMani&&q.maniNelContatto===2));
    assert.ok(centraliArcade.some(q=>q.esito==='presa'&&q.doppiaRegistrata),'una presa a due mani è effettivamente ottenibile sul rigore');
    assert.ok(centraliArcade.some(q=>!q.dueMani&&q.maniNelContatto===1));
    for(const q of prove.filter(q=>q.anticipo<0||q.condizione.miraZ!==undefined)){
      assert.equal(q.esito,'gol','tuffo errato o tardivo: il pallone attraversa il settore libero');
      assert.equal(q.parte,null);
    }
    const anticipato=prove.find(q=>q.anticipo===.88);
    assert.deepEqual(anticipato.ricaduta,{gesto:'ricaduta',dueMani:false},'nella ricaduta possono alzarsi entrambe le mani senza acquisire la presa doppia');
    assert.ok(anticipato.zRilascio*dir<-.18&&Math.abs(anticipato.zRilascio)<=.38+1e-8,'il portiere sposta il corpo verso il lato scelto prima del tiro');
    assert.ok(anticipato.maxUscitaDallaLinea<1e-8,'la spinta resta lungo la linea di porta a ogni tick precedente al tiro');
    assert.ok(anticipato.campioniRicaduta>4&&anticipato.spintaSecondaria<1e-8,'nella ricaduta il portiere non prende una seconda spinta laterale');
    const letture=prove.filter(q=>settore(q,0,.48));
    assert.equal(letture.find(q=>!q.condizione.deriva&&!q.condizione.fintato&&!q.condizione.stamina).dueMani,true);
    for(const q of letture.filter(q=>q.condizione.deriva||q.condizione.fintato||q.condizione.stamina)){
      assert.equal(q.dueMani,false,'deriva, stanchezza o finta tolgono la presa stabile a due mani');
    }
    const laterale=prove.find(q=>settore(q,.82,.34));
    assert.equal(laterale.scelta,'laterale');assert.deepEqual(laterale.maniFisiche,[25]);
    for(const q of prove.filter(q=>q.bersaglio[0]===0&&q.bersaglio[1]>=.86)){
      assert.equal(q.scelta,'sopraTesta');
      if(q.bersaglio[1]<1.9){
        assert.equal(q.parte,'mano');assert.ok(q.punto[1]>q.testaY+.18);
      }else assert.equal(q.parte,null,'la palla troppo alta esce dalla portata fisica');
    }
    const schizzo=prove.filter(q=>q.condizione.rimbalzo);
    for(const q of schizzo.filter(q=>q.rimbalzo))assert.ok(q.rimbalzo.punto[1]<RAGGIO+.06,'il pallone tocca veramente la superficie prima di risalire');
    const assente=schizzo.find(q=>q.condizione.portiereFuori);
    assert.ok(assente.rimbalzo&&assente.salito&&!assente.parte,'tiro di controllo: senza contatto il pallone rimbalza davvero');
    for(const z of [0,.48]){
      const presente=schizzo.find(q=>q.bersaglio[0]===z&&q.condizione.uscita&&!q.condizione.portiereFuori);
      const arretrato=schizzo.find(q=>q.bersaglio[0]===z&&!q.condizione.uscita);
      assert.equal(presente.scelta,'uscitaBassa');
      assert.ok(presente.apertura>.2&&Math.abs(goalX(teams[0]))-Math.abs(presente.inizioGK)>1.5);
      assert.ok((presente.inizioGK-presente.xGK)*dir>.12,'l’uscita prosegue davvero dopo il rilascio');
      assert.equal(presente.parte,'mano');assert.equal(presente.dueMani,false);assert.equal(presente.rimbalzo,null);
      assert.ok(presente.tempo<assente.rimbalzo.t);
      assert.equal(arretrato.scelta,'basso');
      assert.ok(arretrato.rimbalzo&&arretrato.salito&&arretrato.rimbalzo.t<arretrato.tempo);
      assert.equal(arretrato.parte,'mano','il portiere rimasto indietro para solo dopo il rimbalzo');
    }
    const larga=schizzo.find(q=>q.bersaglio[0]===2.85&&q.condizione.uscita);
    assert.ok(larga.rimbalzo&&larga.salito&&larga.parte===null);
    assert.notEqual(larga.scelta,'uscitaBassa','il gesto anticipato è riservato a palloni arrivabili');
  }
  console.log(`Verificati ${speciali.length} casi appaiati: angolo del tuffo, lettura del centro, mani sopra il capo, uscita e rimbalzo in entrambe le direzioni.`);
}
