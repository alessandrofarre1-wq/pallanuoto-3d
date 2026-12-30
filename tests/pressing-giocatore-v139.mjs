import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';

avviaMotoreNode();
globalThis.window=globalThis;
let seme=139;
window.__rnd=()=>{
  seme=(seme+0x6d2b79f5)|0;
  let r=Math.imul(seme^(seme>>>15),1|seme);
  r=(r+Math.imul(r^(r>>>7),61|r))^r;
  return ((r^(r>>>14))>>>0)/4294967296;
};
const S=await import('../src/stato.js');
const {game,ball,teams,ownGoalX,setCtrl}=S;
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {resetDisposizioneTattica}=await import('../src/entrate.js');
const {FORM,dist}=await import('../src/costanti.js');
const {kickoff}=await import('../src/regole.js');
const {update}=await import('../src/partita.js');
const {inp}=await import('../src/input.js');
const {azzeraStatistiche}=await import('../src/statistiche.js');
const {aggiornaDifesa,uomoDi,markTarget}=await import('../src/ia.js');
const {coordinaDifesa}=await import('../src/difesa-coordinata.js');

// Il secondo tempo parte dal vero scatto. La levetta porta il difensore selezionato
// sul croato in possesso, anche quando il controllo passa a un altro atleta.
function scatto(){
  const [srb,cro]=teams;
  applicaSquadre('SRB','CRO');
  for(const t of teams){
    applicaSchema(t,copiaSchema('arco'));
    Object.assign(t,{human:t===srb,score:t===srb?0:2,defPlay:2,atkPlay:0,timeouts:2,coda:[],cambio:null});
  }
  Object.assign(game,{period:2,clock:180,shot:28,time:200,possT:200,possTeam:null,autoplay:false});
  azzeraStatistiche();kickoff();
  const difensori=srb.players.slice(1),riferimento=174.5;
  let ultimoPortatore=null,nuoveRicezioni=0,schierata=false;
  for(let i=0;i<60*20&&game.clock>riferimento-1.5;i++){
    const h=ball.holder;
    inp.x=inp.z=0;
    if(game.scattando)inp.x=-srb.dir*.1;
    else if(h?.team===cro&&S.ctrl){
      const dx=h.x-.55*srb.dir-S.ctrl.x,dz=h.z-S.ctrl.z,metri=Math.max(.35,Math.hypot(dx,dz));
      inp.x=dx/metri;inp.z=dz/metri;
    }
    update(1/60);
    if(game.clock>riferimento+1e-8)continue;
    assert.equal(game.possTeam?.short,cro.short,'il possesso del primo scatto resta croato');
    const ricevente=ball.holder;
    if(!ricevente){assert.equal(ball.kind,'pass','palla in volo tra le due prese');continue;}
    assert.equal(ricevente.team.short,cro.short);
    if(ultimoPortatore&&ultimoPortatore!==ricevente)nuoveRicezioni++;
    assert(nuoveRicezioni<=1,'difesa ancora disordinata dopo la ricezione successiva');
    ultimoPortatore=ricevente;
    const interni=cro.players.slice(1).filter(p=>p!==ricevente&&Math.hypot(p.x-ownGoalX(srb),p.z)<8);
    const sulPortatore=difensori.filter(d=>dist(d,ricevente)<1.9);
    schierata=interni.length>=2&&interni.every(p=>difensori.some(d=>dist(d,p)<=2))&&
      sulPortatore.length===1&&sulPortatore[0]===S.ctrl;
    if(schierata)break;
  }
  assert(schierata&&riferimento-game.clock<=1.5,'entro 1,5 s: solo l’umano sul portatore, tutti gli interni entro 2 m');
  const zuvela=cro.players.find(p=>p.name==='Zuvela');
  assert.ok(zuvela&&difensori.some(d=>uomoDi(d)===zuvela&&dist(d,zuvela)<2),'copertura di Žuvela');
  return riferimento-game.clock;
}
const riassetto=scatto();
window.__rnd=()=>.51;

function scena(dir,schema=2){
  applicaSquadre('SRB','CRO');
  const [dif,att]=teams;
  Object.assign(game,{state:'play',time:100,period:2,clock:176,shot:24,autoplay:false,possTeam:att,possT:96});
  for(const t of teams){
    applicaSchema(t,copiaSchema('arco'));resetDisposizioneTattica(t);
    Object.assign(t,{human:t===dif,dir:t===dif?dir:-dir,defPlay:schema,rallDue:null,contro:null,doubleP:null});
    for(const p of t.players)Object.assign(p,{excluded:false,uscendo:false,stunUntil:0,rientro:null,freeThrow:false,cut:null});
  }
  setCtrl(null);
  const metti=(p,prof,z)=>Object.assign(p,{x:ownGoalX(dif)+dir*prof,z:dir*z,vx:0,vz:0});
  const marca=q=>dif.players.find(d=>!d.isGK&&uomoDi(d)===q);
  const allinea=()=>{for(const d of dif.players.slice(1)){
    const a=uomoDi(d);Object.assign(d,{x:a.x-dir*.7,z:a.z,lagX:a.x,lagZ:a.z});
  }};
  for(const a of att.players.slice(1))metti(a,...FORM[a.i]);
  allinea();
  const boa=att.players[1],h=att.players[4],mio=att.players[3];
  const riceve=q=>Object.assign(ball,{holder:q,state:'held',kind:null,target:null,x:q.x,z:q.z});
  riceve(h);
  const aggiorna=(dt=1/60)=>{game.time+=dt;aggiornaDifesa(dif,dt);};
  return {dif,att,h,mio,boa,marca,riceve,metti,allinea,aggiorna};
}

for(const dir of [1,-1]){
  // Il controllato prende fisicamente il portatore. Il compagno raggiunge il precedente
  // uomo del controllato anche se il primo passaggio arriva proprio a quest'ultimo.
  for(const caso of ['presa','incrocio','da dietro','tiro libero','raddoppio manuale','zona','zona M']){
    const modo=caso==='zona'?1:caso==='zona M'?3:2;
    const {dif,h,mio,marca,metti,allinea,riceve,aggiorna}=scena(dir,modo);
    metti(h,5.5,1.8);metti(mio,5.2,-1.2);allinea();riceve(h);
    const umano=marca(mio),compagno=marca(h);
    metti(umano,caso==='da dietro'?6.4:5,1.8);metti(compagno,4.7,.3);
    const pos=[umano.x,umano.z,compagno.x,compagno.z];
    setCtrl(umano);
    if(caso==='raddoppio manuale')Object.assign(dif,{doubleP:compagno,doubleSu:h,doubleUntil:game.time+2});
    h.freeThrow=caso==='tiro libero';
    aggiorna();aggiorna(.1);
    assert.ok(uomoDi(umano)===mio,'nessuna consegna per il solo contatto iniziale');
    if(caso==='incrocio')metti(umano,6.6,3);
    aggiorna(.22);
    assert.equal(dif.defPlay,modo);
    // v2.72 (Ale 30/12: il compagno «viene a difendere con me sullo stesso uomo e perde il suo»): la consegna vale anche nella zona e nella M
    if(!['presa','zona','zona M'].includes(caso)){assert.ok(uomoDi(umano)===mio,caso);continue;}
    if(caso!=='presa'){
      assert.ok(S.ctrl===umano&&uomoDi(umano)===h&&uomoDi(compagno)!==h,caso+': il compagno lascia il portatore a chi gioca');
      assert.deepEqual([umano.x,umano.z,compagno.x,compagno.z],pos,'nessuno è spostato dalla consegna');
      assert.equal(new Set(dif.players.slice(1).map(uomoDi)).size,6,caso+': un uomo per ciascuno');
      continue;
    }
    assert.ok(S.ctrl===umano&&uomoDi(umano)===h&&uomoDi(compagno)===mio,'consegna reciproca con controllo umano');
    assert.deepEqual([umano.x,umano.z,compagno.x,compagno.z],pos,'nessuno è spostato dalla consegna');
    assert.equal(new Set(dif.players.slice(1).map(uomoDi)).size,6);
    riceve(mio);aggiorna();
    assert.ok(uomoDi(compagno)===mio&&dist(markTarget(compagno),mio)<1.5,'pressing immediato sul nuovo ricevitore');
  }

  // Se il vecchio marcatore è lontano dal nuovo uomo, un terzo difensore può
  // prenderlo purché il primo arrivi sul suo. Nessun uomo viene abbandonato.
  {
    const {dif,att,h,mio,marca,metti,allinea,riceve,aggiorna}=scena(dir);
    const terzoUomo=att.players[5],umano=marca(mio),compagno=marca(h),terzo=marca(terzoUomo);
    metti(h,5.4,2.5);metti(mio,3.3,-2.7);metti(terzoUomo,6,2.8);allinea();riceve(h);
    metti(umano,4.9,2.4);metti(terzo,2.7,-2.4);setCtrl(umano);
    // v2.72: il giro completo arriva in una volta sola, senza passare dal marcatore lontano
    aggiorna();aggiorna(.26);
    assert.ok(uomoDi(terzo)===mio&&uomoDi(compagno)===terzoUomo&&uomoDi(umano)===h,'scalata rapida sul ricevitore');
    assert.ok(dist(terzo,mio)<2&&dist(compagno,terzoUomo)<2,'seconda consegna coperta sul campo');
  }

  // La boa supera il difensore controllato. Un compagno può chiuderla solo se dal punto
  // di aiuto riesce ancora a coprire il proprio avversario. Con la zona il perimetro
  // debole può invece essere lasciato secondo la tattica.
  for(const caso of ['vicino','largo','taglia','solo servibile','largo in zona']){
    const modo=caso==='largo in zona'?1:2;
    const {dif,att,h,boa,marca,metti,riceve,allinea}=scena(dir,modo);
    const u=att.players[5],aiuta=marca(u),umano=marca(boa);
    const largo=caso.includes('largo')||caso==='solo servibile';
    metti(h,6,-5);metti(boa,2.7,0);metti(u,largo?6.6:2.9,largo?4.7:1.55);
    allinea();riceve(h);setCtrl(umano);
    if(caso!=='solo servibile')metti(umano,6,0);
    metti(aiuta,largo?4.1:2.25,largo?3.7:1.5);
    if(caso==='taglia')u.cut={};
    const coordina=()=>coordinaDifesa(dif,{uomoDi,centro:boa,palla:h,trans:false,rallenta:null,
      leggiCentro:()=>({ricevibile:true}),cambio:()=>null,aiuti:[aiuta.i]});
    coordina();
    if(caso==='vicino'||caso==='largo in zona'){
      assert.ok(dif.aiutoStato?.q===boa,'aiuto possibile: '+caso);
      if(caso==='vicino'){
        assert.ok(dif.aiutoStato.p===aiuta);
        assert.ok(dist(markTarget(aiuta),u)<=2,'copertura fisica dal punto di aiuto');
        metti(u,6,-1);aiuta.lagX=u.x;aiuta.lagZ=u.z;
        assert.ok(dist(markTarget(aiuta),u)<1.5,'rientra anche prima della successiva lettura collettiva');
        coordina();assert.ok(dif.aiutoStato?.p!==aiuta);
      }else assert.ok(dist(markTarget(dif.aiutoStato.p),uomoDi(dif.aiutoStato.p))>2,'zona: possibile concedere il perimetro');
    }else assert.ok(!dif.aiutoStato,'conserva il proprio uomo: '+caso);
  }
}
console.log('PASS pressing guidato: scatto SRB-CRO, riassetto in '+riassetto.toFixed(2)+' s da 2:54,5 e 26 scene nei due versi.');
