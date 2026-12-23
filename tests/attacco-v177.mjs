// v1.77, moduli veri del gioco senza browser. Tre richieste di Ale:
// - «si ripropone ogni tanto questo avvitamento a destra o sinistra dopo il tiro»: chi ha tirato resta verso la porta, poi gira piano;
// - «non riesce a entrare perché non c'è spazio e si crea un'ammucchiata … meglio avere ordine che casino»: finito lo schema ognuno va al
//   posto più comodo senza riattraversare l'area, e chi resta bloccato davanti alla porta rinuncia;
// - uomo in più (David Hart): chi ha la palla avanza dove vede più porta, gli altri cercano acqua libera, mai senza palla entro i 2 metri.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=5;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {movePlayer}=await import('../src/fisica.js');
const {doShoot,startAct,updateActs}=await import('../src/tiri.js');
const {riordinaPosti,centroAttacco,occupanteAttacco,occupaPosti,postoAttacco}=await import('../src/entrate.js');
const {tappaAttuale}=await import('../src/schemi-tappe.js');
const {attackTarget,manUp}=await import('../src/ia.js');
const {valoreTiro,puntoConPalla,premioUomo}=await import('../src/uomo-in-piu-movimento.js');
const {DOPO_TIRO,ORDINE,TAPPE_SCHEMI,UOMO_MOVIMENTO:U}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const dt=1/60,giro=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))*180/Math.PI,POSTI={1:[2,5.6],2:[5.5,4.6],3:[7,0],4:[5.5,-4.6],5:[2,-5.6],6:[2.6,0]};
let casi=0;
function scena(dir){
  const [att,dif]=teams;att.dir=dir;dif.dir=-dir;setCtrl(null);
  Object.assign(G,{state:'play',time:G.time+40,period:1,clock:200,shot:18,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,possT:G.time+34,autoplay:true,fermoFallo:null,scattando:false,rimessaLaterale:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null,entrataAzione:null,rotazioneCentro:null,blocco:null,uomo:null,uomoPossT:null,atkPlay:0,defPlay:2});
    for(const p of t.players)Object.assign(p,{vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,stunUntil:0,pressatoUntil:0,freeThrow:false,dopoTiro:null,spinta:null,libera:null,guardaPalla:false,turnedUntil:0,contactT:0,perno:false});}
  att.players.forEach((p,i)=>{if(!i){p.x=-11.5*dir;p.z=0;return;}const q=occupanteAttacco(att,i)??p;const n=[0,6,1,5,2,4,3][i],[d,z]=POSTI[n];Object.assign(q,{x:(12.5-d)*dir,z:z*dir});});
  dif.players.forEach((p,i)=>{const a=att.players[i];Object.assign(p,i?{x:a.x+1*dir,z:a.z*.85}:{x:11.6*dir,z:0});});
  return {att,dif};
}
// DOPO IL TIRO: il computer lo manda via (di lato, indietro, dietro la palla): il corpo resta verso la porta, poi gira senza scatti.
for(const dir of [1,-1])for(const mano of ['D','S'])for(const [vx,vz] of [[-1,0],[0,1],[0,-1],[-.7,.7]]){
  const {att}=scena(dir),p=att.players[5];Object.assign(p,{x:(12.5-5.5)*dir,z:1.5*dir,mano,fx:dir,fz:0});giveBall(p);
  assert.ok(startAct(p,'shot',.12,()=>doShoot(p,.8,false,0))!==false);let f=0;
  for(;B.holder===p&&f<120;f++){G.time+=dt;updateActs(dt);movePlayer(p,0,0,false,dt);}
  assert.ok(B.state==='flight'&&p.dopoTiro,'il tiro parte');
  const f0=Math.atan2(-p.z,goalX(att)-p.x);let massimo=0,passo=0,prec=Math.atan2(p.fz,p.fx),x0=p.x,z0=p.z;
  for(let t=0;t<DOPO_TIRO.tiene-.02;t+=dt){G.time+=dt;updateActs(dt);p.guardaPalla=true;movePlayer(p,vx*dir,vz,true,dt);massimo=Math.max(massimo,giro(Math.atan2(p.fz,p.fx)-f0));assert.ok(p.oriz<.35,'non riparte subito a nuoto');}
  assert.ok(massimo<20,`dopo il tiro il corpo resta verso la porta (${massimo.toFixed(0)}°, verso ${dir}, mano ${mano}, ${vx},${vz})`);
  assert.ok(Math.hypot(p.x-x0,p.z-z0)>.15,'si sposta comunque di gambe');
  prec=Math.atan2(p.fz,p.fx);
  for(let t=0;t<DOPO_TIRO.raccordo-.05;t+=dt){G.time+=dt;movePlayer(p,vx*dir,vz,false,dt);const a=Math.atan2(p.fz,p.fx);passo=Math.max(passo,giro(a-prec)/dt);prec=a;}
  assert.ok(passo<DOPO_TIRO.giro*180/Math.PI+1,`poi gira piano (${passo.toFixed(0)}°/s)`);
  for(let t=0;t<.2;t+=dt){G.time+=dt;movePlayer(p,vx*dir,vz,false,dt);}assert.equal(p.dopoTiro,null);casi++;
}
{ // se riprende la palla o comincia un altro gesto torna subito libero
  const {att}=scena(1),p=att.players[5];Object.assign(p,{x:8,z:1});giveBall(p);startAct(p,'shot',.05,()=>doShoot(p,.8,false,0));
  while(B.holder===p){G.time+=dt;updateActs(dt);movePlayer(p,0,0,false,dt);}giveBall(p);movePlayer(p,0,1,true,dt);assert.equal(p.dopoTiro,null);casi++;
}
// ORDINE DOPO LO SCHEMA: le due ali si sono scambiate di lato e il 2 è sotto porta; nessuno riattraversa l'area davanti alla porta.
for(const dir of [1,-1]){
  const {att}=scena(dir),a1=occupanteAttacco(att,2),a5=occupanteAttacco(att,3),boa=centroAttacco(att);
  Object.assign(a1,{x:(12.5-2.2)*dir,z:-3.4*dir});Object.assign(a5,{x:(12.5-2.2)*dir,z:3.6*dir});
  riordinaPosti(att);
  assert.equal(centroAttacco(att),boa,'il centroboa resta il centroboa');
  const presi=new Set();for(let i=1;i<=6;i++){const p=occupanteAttacco(att,i);assert.ok(p&&!presi.has(p),'un posto a testa');presi.add(p);}
  const z=i=>att.schema.attacco[i-1][1];
  assert.ok(z(postoAttacco(a1))*-3.4>0&&z(postoAttacco(a5))*3.6>0,'ognuno resta dalla parte dove si trova');casi++;
  const {att:b}=scena(dir),prima=[1,2,3,4,5,6].map(i=>occupanteAttacco(b,i));riordinaPosti(b);
  assert.deepEqual([1,2,3,4,5,6].map(i=>occupanteAttacco(b,i).num),prima.map(p=>p.num),'chi è già a posto non si muove');casi++;
}
// CHI NON RIESCE A ENTRARE RINUNCIA: fermo davanti alla porta per ORDINE.bloccato s; lontano dalla porta o se avanza ancora, no.
{
  const {att}=scena(1),p=att.players[4],prova=(x,z,v)=>{Object.assign(p,{x,z});const m={p,k:0,da:0,arrivo:null,punti:[{x:10.3,z:-3,fino:9,r:0}]};let t=0;for(;t<1.6&&!m.bloccato;t+=dt){p.z-=v*dt;tappaAttuale(m,t);}return m.bloccato?t:null;};
  const t=prova(9.5,1,0);assert.ok(t>ORDINE.bloccato-.05&&t<ORDINE.bloccato+.1,`bloccato: rinuncia dopo ${t?.toFixed(2)} s`);
  assert.equal(prova(9.5,1,.8),null,'se avanza continua');assert.equal(prova(5,1,0),null,'lontano dalla porta non conta');casi+=3;
}
// UOMO IN PIÙ
for(const dir of [1,-1]){
  const {att,dif}=scena(dir);Object.assign(dif.players[6],{excluded:true,x:-13*dir,z:-9});G.shot=16;
  const p=occupanteAttacco(att,4);giveBall(p);p.ricevutoT=G.time;assert.ok(manUp(att));
  const slot={x:p.x,z:p.z},gx=goalX(att);
  const posti=dif.players.map(q=>[q.x,q.z]);dif.players.forEach(q=>{if(!q.isGK)q.x=-6*dir;});
  assert.ok(valoreTiro(att,gx-4*dir,0)>.9&&valoreTiro(att,gx-8.5*dir,0)<.3&&valoreTiro(att,gx-1*dir,5)<.1,'vicino e di fronte è un tiro buono, lontano o sulla linea di fondo no');
  dif.players.forEach((q,i)=>{[q.x,q.z]=posti[i];});
  // un difensore proprio sulla linea: la palla si sposta dove si vede la porta
  const d=dif.players[3];Object.assign(d,{x:p.x+(gx-p.x)*.35,z:p.z*.65});for(const q of dif.players)if(q!==d&&!q.isGK&&!q.excluded&&Math.hypot(q.x-p.x,q.z-p.z)<2.5)Object.assign(q,{x:gx-2*dir,z:-p.z});
  const s=puntoConPalla(p,slot),spostato=Math.hypot(s.x-p.x,s.z-p.z);
  assert.ok(spostato>.7&&spostato<=U.passi.at(-1)+.01,`chi riceve parte con la palla (${spostato.toFixed(2)} m)`);
  assert.ok(valoreTiro(att,s.x,s.z)>=valoreTiro(att,p.x,p.z)&&Math.abs(gx-s.x)>=U.vicino-.01,'verso un tiro migliore, mai troppo sotto');
  for(let k=0;k<90;k++){G.time+=.1;for(const q of att.players){if(q===p||q.isGK)continue;const m=attackTarget(q);if(!m)continue;
    if(Math.abs(m.z)<3.5)assert.ok(Math.abs(gx-m.x)>=2,`regola 2026: senza palla mai davanti alla porta entro i 2 metri (${Math.abs(gx-m.x).toFixed(2)})`);
    q.x+=(m.x-q.x)*.15;q.z+=(m.z-q.z)*.15;}}
  const altri=att.players.filter(q=>q!==p&&!q.isGK);let minimo=9;for(const a of altri)for(const b of altri)if(a!==b)minimo=Math.min(minimo,Math.hypot(a.x-b.x,a.z-b.z));
  assert.ok(minimo>1.2,`i compagni non si ammassano (${minimo.toFixed(2)} m)`);
  assert.ok(altri.every(m=>premioUomo(p,m)>=0));casi++;
}
assert.ok(occupaPosti&&TAPPE_SCHEMI);
console.log(`PASS attacco v1.77: ${casi} casi (corpo fermo dopo il tiro, ordine dopo lo schema, chi è bloccato rinuncia, uomo in più)`);
