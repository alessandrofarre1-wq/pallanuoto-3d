// v2.72 (Ale 30/12, difesa schierata): «il difensore comandato dall'AI viene a difendere con me sullo stesso uomo e perde il suo», «non riesco a
// ripassare tra l'uomo e la porta ma ci rimango a fianco», «nelle entrate gli uomini si scontrano e si crea un ammasso di corpi».
// Motore vero in Node: il pollice è finto, i corpi si muovono con le loro gambe.
import assert from 'node:assert/strict';
import {avviaMotoreNode} from './motore-node.mjs';

avviaMotoreNode();
globalThis.window=globalThis;
let seme=272,senzaCaso=false;      // senzaCaso: niente falli o palle rubate sorteggiati durante la scena
window.__rnd=()=>{
  if(senzaCaso)return .995;
  seme=(seme+0x6d2b79f5)|0;let r=Math.imul(seme^(seme>>>15),1|seme);
  r=(r+Math.imul(r^(r>>>7),61|r))^r;return ((r^(r>>>14))>>>0)/4294967296;
};
const S=await import('../src/stato.js'),{game:G,ball:B,teams,ownGoalX}=S;
const {dist,FORM}=await import('../src/costanti.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const E=await import('../src/entrate.js'),I=await import('../src/ia.js');
const {update}=await import('../src/partita.js'),{inp}=await import('../src/input.js');
const {giroLargo}=await import('../src/giro-largo.js');

function scena(difesa,verso){
  senzaCaso=false;applicaSquadre('ITA','HUN');
  const [dif,att]=teams;
  Object.assign(G,{state:'play',time:100,period:2,clock:176,shot:22,autoplay:false,possTeam:att,possT:92,penalty:null,scattando:false});
  for(const t of teams){
    applicaSchema(t,copiaSchema('arco'));E.resetDisposizioneTattica(t);
    Object.assign(t,{human:t===dif,dir:t===dif?verso:-verso,defPlay:difesa,rallDue:null,contro:null,doubleP:null,difesaCoordinata:null,aiutoStato:null});
    for(const p of t.players)Object.assign(p,{excluded:false,uscendo:false,stunUntil:0,rientro:null,freeThrow:false,cut:null,act:null,vx:0,vz:0,
      stamina:1,contactT:0,scambiatoFino:0,nuovoUomo:null,riprende:0});
  }
  const metti=(p,prof,z)=>Object.assign(p,{x:ownGoalX(dif)+verso*prof,z:verso*z,vx:0,vz:0});
  return {dif,att,metti};
}
const palla=h=>Object.assign(B,{holder:h,state:'held',kind:null,target:null,x:h.x,z:h.z});
const verso=(p,x,z,arrivo=.35)=>{const dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz),k=l>.12?Math.min(1,l/arrivo)/l:0;inp.x=dx*k;inp.z=dz*k;};

// 1. Chi gioca lascia il suo uomo e va su chi ha la palla: il compagno gli lascia il posto e gli altri si dividono gli uomini rimasti.
const esiti=[];
for(const lato of [1,-1])for(const difesa of [1,2,3])for(const [chi,mioPosto] of [[4,2],[4,6],[5,3],[5,6],[6,4],[6,5],[2,4],[3,5]]){
  const {dif,att,metti}=scena(difesa,lato);
  // v2.77: ognuno sul suo posto (lo schema conta i lati dalla parte di chi attacca: -z). Prima erano allo specchio, 2 al posto di 3 e 4 al posto di 5:
  // ora chi ha la palla sul posto di un compagno se lo prende (`postoPreso`) e i posti cambierebbero
  att.players.slice(1).forEach(a=>metti(a,FORM[a.i][0],-FORM[a.i][1]));
  const h=att.players[chi],mio=att.players[mioPosto];if(dist(h,mio)>6.6)continue;
  for(const d of dif.players.slice(1)){
    const a=I.uomoDi(d),gx=ownGoalX(dif)-a.x,gz=-a.z,l=Math.hypot(gx,gz);
    Object.assign(d,{x:a.x+gx/l*.85,z:a.z+gz/l*.85,lagX:a.x,lagZ:a.z});
  }
  G.sfida={fermi:new Set(att.players),osserva(){}};palla(h);
  const io=dif.players.find(d=>!d.isGK&&I.uomoDi(d)===mio);S.setCtrl(null);
  for(let f=0;f<60;f++){inp.x=inp.z=0;update(1/60);}      // la difesa si sistema
  // chi attacca sta fermo: niente schemi, che cambierebbero i posti senza muovere i corpi
  att.entrataDopo=Infinity;att.schemiPossesso={possT:G.possT,n:9,ultimo:Infinity};att.entrataAzione=null;
  const posti=()=>att.players.map(E.postoAttacco).join(),iniziali=posti();
  senzaCaso=true;S.setCtrl(io);
  let arrivo=null,inDue=0,fine=null;
  for(let f=0;f<60*4;f++){
    G.shot=20;const gx=ownGoalX(dif)-h.x,gz=-h.z,g=Math.hypot(gx,gz)||1,k=dist(io,h)>1.9?0:.85;
    verso(io,h.x+gx/g*k,h.z+gz/g*k);inp.sprint=false;update(1/60);
    if(G.state!=='play'||B.holder!==h)break;
    if(arrivo===null&&dist(io,h)<1.4)arrivo=f/60;
    const altri=dif.players.filter(d=>!d.isGK&&d!==io&&dist(d,h)<1.7).length;
    if(arrivo!==null&&altri)inDue+=1/60;
    fine={altri,coperto:dif.players.some(d=>!d.isGK&&d!==io&&dist(d,mio)<2)};
  }
  assert.equal(posti(),iniziali,'la scena resta la stessa');
  assert.ok(arrivo!==null&&fine,`difesa ${difesa}, palla al posto ${chi}: chi gioca arriva sull'uomo`);
  // nella M chi esce sul 3 fa l'aggressore e tiene il suo uomo: i compagni restano ai loro compiti
  if(difesa!==3||chi!==6)assert.ok(I.uomoDi(io)===h,`difesa ${difesa}, posto ${chi}: l'uomo con la palla è di chi gioca`);
  assert.equal(new Set(dif.players.slice(1).map(I.uomoDi)).size,6,'un uomo per ciascuno');
  assert.equal(fine.altri,0,`difesa ${difesa}, palla al posto ${chi}, uomo ${mioPosto}: nessun compagno resta sullo stesso uomo`);
  if(difesa===2)assert.ok(fine.coperto,`pressing, palla al posto ${chi}: l'uomo lasciato dal giocatore ${mioPosto} è preso da un compagno`);
  esiti.push(inDue);
}
const medio=esiti.reduce((a,b)=>a+b,0)/esiti.length;
assert.ok(medio<.8,`in due sullo stesso uomo per ${medio.toFixed(2)} s in media dopo l'arrivo`);

// 2. Di fianco a chi nuota verso la porta, spingendo verso il posto davanti a lui si torna fra l'uomo e la porta.
const tempi=[];
for(const lato of [1,-1])for(const [prof,z] of [[6.8,0],[5.5,3.2]])for(const gradi of [90,130])for(const segno of [1,-1]){
  const {dif,att,metti}=scena(2,lato);
  att.players.slice(1).forEach(a=>metti(a,12+a.i,-6+2*a.i));dif.players.slice(1).forEach(a=>metti(a,13+a.i,-6+2*a.i));
  const h=att.players[5],io=dif.players.find(d=>!d.isGK&&I.uomoDi(d)===h);metti(h,prof,z);
  const a=Math.atan2(-h.z,ownGoalX(dif)-h.x)+segno*gradi*Math.PI/180;
  Object.assign(io,{x:h.x+Math.cos(a)*.84,z:h.z+Math.sin(a)*.84});
  G.sfida={fermi:new Set([...att.players,...dif.players.filter(d=>d!==io)]),osserva(){}};palla(h);S.setCtrl(io);senzaCaso=true;
  let fatto=null;
  for(let f=0;f<60*3;f++){
    G.shot=20;B.holdTime=.1;const gx=ownGoalX(dif)-h.x,gz=-h.z,g=Math.hypot(gx,gz)||1;if(g<1.6)break;
    h.vx=gx/g;h.vz=gz/g;      // nuota verso la porta a 1 m/s: lo sposta il motore
    const dx=io.x-h.x,dz=io.z-h.z;if((dx*gx+dz*gz)/(Math.hypot(dx,dz)*g)>.7){fatto=f/60;break;}
    verso(io,h.x+gx/g*.9,h.z+gz/g*.9,.01);inp.sprint=false;update(1/60);
    assert.ok(Math.hypot(io.x-h.x,io.z-h.z)>.6,'i corpi non si attraversano');
    if(G.state!=='play')break;
  }
  assert.ok(fatto!==null,`da ${gradi} gradi, a ${prof} m: chi gioca ripassa fra l'uomo e la porta entro 3 s`);
  tempi.push(fatto);
}
G.sfida=null;

// 3. Chi attraversa in uno schema gira attorno al centroboa e al suo marcatore; chi non li ha sulla strada va dritto.
for(const lato of [1,-1]){
  const {dif,att,metti}=scena(2,lato),boa=att.players[1],suo=dif.players.find(d=>!d.isGK&&I.uomoDi(d)===boa),p=att.players[3];
  // punti visti dalla porta che attacca chi passa
  metti(boa,2.7,-.9);metti(suo,3.5,-.7);
  const passa=(da,a)=>{
    metti(p,...da);const q={x:ownGoalX(dif)+lato*a[0],z:lato*a[1]};let minimo=Infinity,strada=0;
    for(let i=0;i<200&&Math.hypot(q.x-p.x,q.z-p.z)>.15;i++){
      const g=giroLargo(p,q),l=Math.hypot(g.x-p.x,g.z-p.z)||1;p.x+=(g.x-p.x)/l*.08;p.z+=(g.z-p.z)/l*.08;strada+=.08;
      minimo=Math.min(minimo,dist(p,boa),dist(p,suo));
    }
    assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<=.16,'arriva dove deve');return {minimo,strada};
  };
  const attraversa=passa([2.4,-5],[4.4,2.6]);
  assert.ok(attraversa.minimo>1.25,`passa largo attorno al duello: ${attraversa.minimo.toFixed(2)} m`);
  assert.ok(attraversa.strada<9.6,`senza un giro inutile: ${attraversa.strada.toFixed(1)} m`);
  metti(p,6.5,4);const libera={x:ownGoalX(dif)+lato*2.6,z:lato*4.6};
  assert.deepEqual(giroLargo(p,libera),libera,'strada libera: va dritto');
}
console.log(`PASS difesa chiara: ${esiti.length} scene con pressing, zona e M senza doppioni (${medio.toFixed(2)} s in due dopo l'arrivo), ${tempi.length} recuperi in ${(tempi.reduce((a,b)=>a+b,0)/tempi.length).toFixed(1)} s, giro largo attorno al centroboa.`);
process.exit(0);
