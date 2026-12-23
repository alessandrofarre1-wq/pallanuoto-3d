// v1.73, manuale FIN «Dentro la pallanuoto», capitoli sul centroboa (Mistrangelo) e sul suo difensore (Porzio). Moduli veri del gioco,
// senza browser: il marcatore in pressing sta sulla linea fra la palla e la boa e ci torna girandole intorno; la boa aspetta di spalle
// alla porta; la palla va dal lato che la boa apre. In più: dopo un fallo in attacco nessun ingombro può tenere fermo il gioco.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX,allPlayers}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema,numeroPosizione}=await import('../src/schemi.js');
const {giveBall,restituisciSuControfallo}=await import('../src/regole.js');
const {uomoDi,attackTarget}=await import('../src/ia.js');
const {centroAttacco,postoAttacco}=await import('../src/entrate.js');
const {anticipoTarget,leggiCentro}=await import('../src/centroboa.js');
const {movePlayer}=await import('../src/fisica.js');
const {bestPassTarget}=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {apriAzione,azioneAperta}=await import('../src/statistiche.js');
const {POSIZIONE_BOA:P}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
const dt=1/60,POSTI={1:[2,5.6],2:[5.5,4.6],3:[7,0],4:[5.5,-4.6],5:[2,-5.6],6:[2.6,0]},dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function scena(dir,palla,difesa=2){
  const [att,dif]=teams;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:18,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,autoplay:true,fermoFallo:null,rimessaLaterale:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null,lasciato:null,emmeSu:null,aiutoStato:null,doubleP:null,blocco:null,chiamataAttacco:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===att?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,cut:null,charging:false,act:null,freeThrow:false,
      pressatoUntil:0,contactT:0,giraBoa:0,girata:null,turnedUntil:0});}
  dif.defPlay=difesa;
  const n={},lato=Math.sign(attackTarget(att.players.find(q=>!q.isGK&&numeroPosizione(postoAttacco(q))===2)).z)||1;
  for(const q of att.players)if(!q.isGK){const k=numeroPosizione(postoAttacco(q));n[k]=q;Object.assign(q,{x:gx-dir*POSTI[k][0],z:POSTI[k][1]*lato});}
  Object.assign(dif.players[0],{x:gx-dir*.7,z:0});
  giveBall(n[palla]);setCtrl(null);Object.assign(B,{state:'held',holder:n[palla],x:n[palla].x,z:n[palla].z,y:.3,holdTime:.5});
  for(const d of dif.players)if(!d.isGK){const u=uomoDi(d);Object.assign(d,{x:u.x+dir*.8,z:u.z*.95,lagX:u.x,lagZ:u.z});}
  return {att,dif,gx,n,boa:n[6],marca:dif.players.find(d=>!d.isGK&&uomoDi(d)===n[6])};
}
// Come nel ciclo di gioco (partita.js): vicino al posto scivola sulle gambe a mezza forza, deciso ci va pieno.
const muoviVerso=(p,tg)=>{let mx=tg.x-p.x,mz=tg.z-p.z;const l=Math.hypot(mx,mz)||1,k=(l>.12?Math.min(1,l/.8):0)*(tg.deciso||tg.sprint?1:.48);mx*=k/l;mz*=k/l;movePlayer(p,mx,mz,false,dt);};
const angolo=(boa,d,q=B)=>Math.acos(((d.x-boa.x)*(q.x-boa.x)+(d.z-boa.z)*(q.z-boa.z))/dist(d,boa)/dist(q,boa))*180/Math.PI;
let casi=0;
for(const dir of [1,-1]){
  // IL MARCATORE IN PRESSING: parte dietro la boa ferma e arriva davanti, dalla parte della palla, girandole intorno.
  for(const palla of [1,2,3,4,5]){
    const {boa,marca,gx}=scena(dir,palla),caso=`palla al ${palla}, verso ${dir}`;
    assert.equal(centroAttacco(boa.team),boa);
    Object.assign(marca,{x:boa.x+dir*.9,z:0});
    let minimo=9,quando=null,t=0;
    for(;t<4;t+=dt){
      G.time+=dt;boa.vx=boa.vz=0;muoviVerso(marca,anticipoTarget(marca,boa));
      minimo=Math.min(minimo,dist(marca,boa));if(quando===null&&angolo(boa,marca)<30)quando=t;
    }
    assert.ok(quando!==null&&quando<3.4,`in anticipo entro 3-4 secondi, come nel manuale (${caso}: ${quando})`);
    assert.ok(minimo>.6,`le gira intorno, non la attraversa (${caso}: ${minimo.toFixed(2)})`);
    assert.ok(angolo(boa,marca)<30&&!leggiCentro(boa,marca,B).ricevibile,'poi ci resta e la boa non è servibile '+caso);
    // Conquistata la posizione spinge verso la porta, se la palla è davanti e la boa non è già sui 2 metri.
    const tg=anticipoTarget(marca,boa),spinge=palla===2||palla===3||palla===4;
    assert.ok(Math.abs(dist(tg,boa)-(spinge?P.spinta:.96))<1e-6,`${spinge?'spinge':'resta a contatto'} ${caso}`);
    boa.x=gx-dir*2.1;assert.ok(dist(anticipoTarget(marca,boa),boa)>.9,'sui 2 metri non la spinge oltre '+caso);
    casi++;
  }
  // Legge il passaggio mentre la palla viaggia, prima se la Difesa è alta.
  {
    const {boa,marca,n}=scena(dir,2);Object.assign(marca,{x:boa.x-dir*.7,z:boa.z+Math.sign(n[2].z)*.65});
    Object.assign(B,{state:'flight',kind:'pass',holder:null,shooter:n[2],target:n[4],tx:n[4].x,tz:n[4].z,x:n[2].x,z:n[2].z,flightT:.02});
    const prima=anticipoTarget(marca,boa);B.flightT=P.lettura[0]+.01;const dopo=anticipoTarget(marca,boa);
    assert.ok(angolo(boa,dopo,n[4])<angolo(boa,prima,n[4])-20,'dopo l’attimo di lettura va già verso chi riceve');
    const def=marca.st.def;B.flightT=P.lettura[0]-P.lettura[1]*.9;
    marca.st.def=1;const bravo=anticipoTarget(marca,boa);marca.st.def=0;const scarso=anticipoTarget(marca,boa);marca.st.def=def;
    assert.ok(angolo(boa,bravo,n[4])<angolo(boa,scarso,n[4])-20,'chi difende meglio legge prima');
    // Sul passaggio alla boa stessa resta sulla linea della palla.
    B.target=boa;B.tx=boa.x;B.tz=boa.z;assert.ok(angolo(boa,anticipoTarget(marca,boa),B)<40,'palla per la boa: sulla linea del passaggio');casi++;
  }
  // Mentre un compagno della boa entra il marcatore non si stacca: con il giro largo finiva sulla strada di chi taglia e gli schemi
  // della v1.65 non liberavano più nessuno.
  {
    const {boa,marca,n}=scena(dir,3);Object.assign(marca,{x:boa.x+dir*.9,z:0});
    assert.ok(Math.abs(dist(anticipoTarget(marca,boa),boa)-P.giro.largo)<1e-6,'senza entrate si stacca e le gira intorno');
    n[2].cut={x:boa.x,z:0};const t=anticipoTarget(marca,boa);n[2].cut=null;
    assert.ok(dist(t,boa)<1&&!t.deciso,'durante un’entrata resta addosso alla boa');casi++;
  }
  // Con la zona e la M resta dietro, come ha chiesto Ale.
  for(const difesa of [1,3]){const {boa,marca}=scena(dir,3,difesa),t=anticipoTarget(marca,boa);assert.ok((t.x-boa.x)*dir>.6,'zona e M: fra la boa e la porta');casi++;}
  // LA BOA ASPETTA DI SPALLE ALLA PORTA anche con la palla all'ala; quando il passaggio è per lei si gira sulla palla.
  for(const palla of [1,2,3,4,5]){
    const {boa,gx}=scena(dir,palla);for(let i=0;i<90;i++){G.time+=dt;movePlayer(boa,0,0,false,dt);boa.vx=boa.vz=0;}
    const spalle=(boa.fx*(gx-boa.x)-boa.fz*boa.z)/dist(boa,{x:gx,z:0});
    assert.ok(spalle<-.5,`di spalle con la palla al ${palla} (${spalle.toFixed(2)})`);casi++;
  }
  {
    const {boa,n}=scena(dir,1);Object.assign(B,{state:'flight',kind:'pass',holder:null,shooter:n[1],target:boa,tx:boa.x,tz:boa.z,flightT:.1});
    for(let i=0;i<60;i++){G.time+=dt;movePlayer(boa,0,0,false,dt);}
    assert.ok((boa.fx*(B.x-boa.x)+boa.fz*(B.z-boa.z))/dist(boa,B)>.9,'il passaggio è per lei: guarda la palla');casi++;
  }
  // IL LATO CHE LA BOA APRE: il 3 ha la palla, il marcatore sta davanti alla boa da una parte; la palla va dall'altra.
  for(const chiuso of [2,4]){
    const {boa,marca,n,att,dif}=scena(dir,3),aperto=6-chiuso,lato=Math.sign(n[chiuso].z);
    for(const d of dif.players)if(!d.isGK&&d!==marca){const u=uomoDi(d);Object.assign(d,{x:u.x+dir*1.6,z:u.z*.9});}
    Object.assign(marca,{x:boa.x-dir*.7,z:lato*.55});
    apriAzione(att,'parita');azioneAperta().t0=G.time-14;G.shot=12;
    assert.ok(leggiCentro(boa,marca,n[aperto]).apertura>leggiCentro(boa,marca,n[chiuso]).apertura+.3,'la scena apre il lato del '+aperto);
    assert.ok(bestPassTarget(n[3],false)===n[aperto],`con il marcatore dalla parte del ${chiuso} la palla va al ${aperto}, verso ${dir}`);casi++;
  }
}
// FALLO IN ATTACCO: la palla cade fra tre avversari che marcano i compagni del battitore (posizioni di una partita vera, una su otto: il
// gioco restava fermo per sempre).
const FOLLA={A:[[-11.3,-.3],[9.1,.8],[10.4,1.7],[9.6,1.4],[7.8,2.1],[7.5,0],[6.7,-4.2]],B:[[11.4,-.7],[8.4,0],[10.8,.5],[11.3,1.8],[7.7,-4.5],[8.8,2.1],[10.2,.9]]};
for(const dir of [1,-1]){
  const {att,dif,boa}=scena(dir,3);
  FOLLA.A.forEach(([x,z],i)=>Object.assign(att.players[i],{x:x*dir,z}));FOLLA.B.forEach(([x,z],i)=>Object.assign(dif.players[i],{x:x*dir,z}));
  restituisciSuControfallo(boa,dif.players[6]);const r=G.rimessaLaterale;assert.equal(r?.tipo,'controfallo');
  Object.assign(r,{fase:'recupera',attesa:1,raccolta:false,punto:{x:9.72*dir,z:1.28},battitore:dif.players[6],raccoglitore:dif.players[4]});
  Object.assign(B,{state:'dead',holder:null,x:9.7*dir,z:1.3,y:.1,vx:0,vy:0,vz:0,inUscita:false});
  let f=0;while(G.state==='stop'&&f++<60*12)update(dt);
  assert.ok(G.state==='play'&&f<60*4,`si riprende a giocare (${(f/60).toFixed(1)} s)`);
  assert.ok(allPlayers.every(p=>Number.isFinite(p.x+p.z))&&G.possTeam===dif);casi++;
}
// v1.76: palla già raccolta un po' avanti al punto del fallo, con un avversario e un compagno in fila sulla strada (posizioni di una partita
// vera, trovate dalla prova dei cambi): chi batte non riusciva a tornare indietro e il gioco restava fermo per sempre.
const FILA={A:[[-11.63,-.92],[-8.333,2.828],[-11.087,1.055],[-9.441,-.743],[-8.781,-1.201],[-8.99,-5.311],[-9.487,.948]],B:[[11.35,-.29],[-8.506,.787],[-7.765,-1.035],[-7.285,2.642],[-8.024,-5.153],[-10.282,1.036],[-8.329,-.541]]};
for(const dir of [1,-1])for(const indietro of [.205,1.2,2]){
  const {att,dif}=scena(-dir,3);      // qui batte chi difende: la sua porta è quella vicina
  FILA.A.forEach(([x,z],i)=>Object.assign(dif.players[i],{x:x*dir,z}));FILA.B.forEach(([x,z],i)=>Object.assign(att.players[i],{x:x*dir,z}));
  // l'avversario sulla strada marca proprio il compagno che sta dietro: torna sempre lì, spalla contro spalla con chi batte
  const dietroLui=dif.players[2],suo=uomoDi(att.players[5]);if(suo!==dietroLui)[suo.x,suo.z,dietroLui.x,dietroLui.z]=[dietroLui.x,dietroLui.z,suo.x,suo.z];
  restituisciSuControfallo(att.players[5],dif.players[6]);const r=G.rimessaLaterale;
  Object.assign(r,{fase:'recupera',attesa:1.5,raccolta:true,punto:{x:(-9.487-indietro)*dir,z:1.029},battitore:dif.players[6],raccoglitore:dif.players[5],lanciatore:dif.players[5]});
  Object.assign(B,{state:'dead',holder:null,x:-9.634*dir,z:1.124,y:.15,vx:0,vy:0,vz:0,inUscita:false});
  let f=0;while(G.state==='stop'&&f++<60*20)update(dt);
  assert.ok(G.state==='play'&&f<60*6.5,`palla raccolta avanti di ${indietro} m: si riprende a giocare (${(f/60).toFixed(1)} s)`);
  const b=B.holder;assert.ok(b===dif.players[6]&&(b.x-r.punto.x)*dir<.75,`batte vicino al punto del fallo (${((b.x-r.punto.x)*dir).toFixed(2)} m)`);
  console.log(`  strada chiusa, ${indietro} m: riprende in ${(f/60).toFixed(1)} s, a ${((b.x-r.punto.x)*dir).toFixed(2)} m`);casi++;
}
console.log(`manuale-boa v1.73: ${casi} casi, tutto a posto`);
