// v1.75, manuale FIN «Dentro la pallanuoto»: zone 1, 2, 3 e 4. Moduli veri del gioco, senza browser: chi torna verso il centroboa, la
// linea del passaggio sempre coperta (da chi torna o dal marcatore davanti), l'uscita sul tiro, la zona scelta secondo i tiratori e la
// scelta di chi gioca. In più: con un uomo in meno i cinque restano raccolti davanti alla porta.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX,ownGoalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema,numeroPosizione,validaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {uomoDi,attackTarget,markTarget,aggiornaDifesa,passaAZona,pericoloTiro}=await import('../src/ia.js');
const {centroAttacco,postoAttacco}=await import('../src/entrate.js');
const {ZONE,marcatoreDavanti,scegliZona}=await import('../src/zona-mista.js');
const {movePlayer}=await import('../src/fisica.js');
const {FORM_UP}=await import('../src/costanti.js');
const {ZONA_MISTA:Z}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
const dt=1/60,POSTI={1:[2,5.6],2:[5.5,4.6],3:[7,0],4:[5.5,-4.6],5:[2,-5.6],6:[2.6,0]},dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const numero=q=>numeroPosizione(postoAttacco(q));
function scena(dir,palla,zona,difesa=1){
  const [att,dif]=teams;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:18,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,possT:G.time+50,autoplay:true,fermoFallo:null,rimessaLaterale:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null,lasciato:null,emmeSu:null,aiutoStato:null,doubleP:null,blocco:null,chiamataAttacco:null,zona:null,posti:null,postiT:null,postiAssegnati:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===att?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,cut:null,charging:false,act:null,freeThrow:false,
      pressatoUntil:0,contactT:0,giraBoa:0,girata:null,turnedUntil:0});}
  dif.defPlay=difesa;dif.zonaScelta=zona;
  const n={},lato=Math.sign(attackTarget(att.players.find(q=>!q.isGK&&numero(q)===2)).z)||1;
  for(const q of att.players)if(!q.isGK){const k=numero(q);n[k]=q;Object.assign(q,{x:gx-dir*POSTI[k][0],z:POSTI[k][1]*lato,lagX:null,lagZ:null});}
  Object.assign(dif.players[0],{x:gx-dir*.7,z:0});
  passa(n[palla]);setCtrl(null);
  const d={};for(const p of dif.players)if(!p.isGK){const u=uomoDi(p);d[numero(u)]=p;Object.assign(p,{x:u.x+dir*.8,z:u.z*.95,lagX:u.x,lagZ:u.z});}
  return {att,dif,gx,n,d,boa:n[6]};
}
const passa=q=>{giveBall(q);Object.assign(B,{state:'held',holder:q,x:q.x,z:q.z,y:.3,holdTime:.5,target:null});};
// Come nel ciclo di gioco: vicino al posto si scivola a mezza forza, «deciso» o «sprint» ci si va pieno. Gli attaccanti stanno fermi.
function nuota(s,secondi,ogni){
  for(let t=0;t<secondi;t+=dt){
    G.time+=dt;aggiornaDifesa(s.dif);
    for(const p of Object.values(s.d)){const tg=markTarget(p);let mx=tg.x-p.x,mz=tg.z-p.z;const l=Math.hypot(mx,mz)||1,k=(l>.12?Math.min(1,l/.8):0)*(tg.deciso||tg.sprint?1:.48);
      movePlayer(p,mx*k/l,mz*k/l,!!tg.sprint,dt);const u=uomoDi(p);p.lagX=u.x;p.lagZ=u.z;}
    ogni?.(t);
  }
}
// distanza di p dal segmento palla–centroboa, e quanto è avanti lungo il segmento (0 centroboa, 1 palla)
function sullaLinea(p,boa,h){const dx=h.x-boa.x,dz=h.z-boa.z,l=Math.hypot(dx,dz),k=((p.x-boa.x)*dx+(p.z-boa.z)*dz)/l;return {m:Math.abs((p.x-boa.x)*dz-(p.z-boa.z)*dx)/l,k:k/l,a:k};}
let casi=0;
assert.deepEqual([ZONE[1],ZONE[2],ZONE[3],ZONE[4]].map(z=>[...z]),[[1,2,3],[2],[2,3,4],[3,4]],'chi torna in ogni zona, come nel manuale');

for(const dir of [1,-1])for(const zona of [1,2,3,4]){
  for(const palla of [1,2,3,4,5]){
    const s=scena(dir,palla,zona),caso=`zona ${zona}, palla al ${palla}, verso ${dir}`,{boa,n,d,dif}=s;
    nuota(s,4);
    assert.equal(dif.zona.n,zona);
    // La strada fra la palla e il centroboa è coperta: da uno di chi torna, o dal marcatore che gli sta davanti.
    const davanti=marcatoreDavanti(zona,palla),coperta=davanti?d[6]:dif.zona.linea?.p;
    assert.ok(coperta,'qualcuno copre il centroboa '+caso);
    const l=sullaLinea(coperta,boa,n[palla]);
    assert.ok(l.m<.45&&l.a>.5&&l.k<.9,`la strada per il centroboa è coperta (${caso}: ${l.m.toFixed(2)} m dalla linea, ${l.a.toFixed(2)} davanti)`);
    if(!davanti)assert.ok(ZONE[zona].includes(numero(uomoDi(coperta))),'la copre uno di quelli che tornano '+caso);
    // Chi torna si abbassa verso il centroboa; chi non torna resta in pressing sul suo uomo (fino a 2 m con la palla dall'altra parte, v0.53).
    for(const k of [1,2,3,4,5]){
      if(k===palla){assert.ok(dist(d[k],n[k])<1.45,`chi marca chi ha la palla è uscito su di lui (${caso}: ${dist(d[k],n[k]).toFixed(2)})`);continue;}
      const m=dist(d[k],n[k]);
      if(ZONE[zona].includes(k))assert.ok(dist(d[k],boa)<dist(n[k],boa)-.8,`il difensore del ${k} torna verso il centroboa (${caso})`);
      else assert.ok(m<2,`il difensore del ${k} resta in pressing (${caso}: ${m.toFixed(2)})`);
    }
    casi++;
  }
  // Parte il passaggio per un uomo di chi torna: il difensore esce subito e quando la palla è lì da poco gli è addosso.
  for(const k of ZONE[zona]){
    const da=k===1?2:k===2?3:k===3?2:3,s=scena(dir,da,zona);nuota(s,3);
    const prima=dist(s.d[k],s.n[k]);
    Object.assign(B,{state:'flight',kind:'pass',holder:null,shooter:s.n[da],target:s.n[k],tx:s.n[k].x,tz:s.n[k].z,flightT:.05});
    const tg=markTarget(s.d[k]);assert.ok(tg.sprint||dist(tg,s.d[k])<=Z.esce,`esce a nuoto mentre la palla viaggia (zona ${zona}, ${k})`);
    nuota(s,.7);passa(s.n[k]);nuota(s,prima>3?1:.6);      // chi copriva la linea del passaggio parte da più lontano
    assert.ok(dist(s.d[k],s.n[k])<1.5,`è uscito sul tiratore (zona ${zona}, ${k}: da ${prima.toFixed(2)} a ${dist(s.d[k],s.n[k]).toFixed(2)})`);
    casi++;
  }
}
// QUALE ZONA: si lasciano più liberi i tiratori peggiori, e la scelta di chi gioca vince sempre.
{
  const s=scena(1,3,0),v=Object.fromEntries([1,2,3,4,5].map(k=>[s.n[k].uid,75])),voto=q=>v[q.uid],bravi=(...ks)=>{for(const k of [1,2,3,4,5])v[s.n[k].uid]=75;for(const k of ks)v[s.n[k].uid]=95;};
  const frz=s.boa.s;s.boa.s={...frz,frz:60,pot:60};
  bravi(4,5);assert.ok([1,2].includes(scegliZona(s.dif,voto)),'tiratori forti a sinistra: si abbassano quelli di destra');
  bravi(1,2);assert.equal(scegliZona(s.dif,voto),4,'tiratori forti a destra: si abbassano 3 e 4');
  bravi(1,3,4,5);assert.equal(scegliZona(s.dif,voto),2,'solo il 2 tira male: torna solo il suo');
  bravi();s.boa.s={...frz,frz:95,pot:95};assert.ok(ZONE[scegliZona(s.dif,voto)].length===3,'centroboa forte: ne tornano tre');
  bravi(1,2);s.dif.zonaScelta=1;assert.equal(scegliZona(s.dif,voto),1,'la zona scelta nella tattica vale più dei conti');
  s.boa.s=frz;s.dif.zonaScelta=0;casi+=5;
}
// FALSO CENTRO: chi lo occupa sta fuori e ha il posto del 6. Prende il numero del posto lasciato dal centroboa vero, così può essere lui
// l'uomo che si lascia tirare (npm run entrate-integrazione).
{
  const s=scena(1,2,0),t=s.att;applicaSchema(t,copiaSchema('falso-centro'));
  for(const q of t.players)if(!q.isGK)Object.assign(q,{x:s.gx-t.schema.attacco[q.i-1][0],z:t.schema.attacco[q.i-1][1]});
  const vero=centroAttacco(t),fuori=t.players.find(q=>!q.isGK&&q!==vero&&numero(q)===6);assert.ok(fuori,'il centroboa di partenza è uscito');
  const salva=t.players.map(q=>q.s);t.players.forEach(q=>{q.s={...q.s,pot:q===fuori?50:95,pre:q===fuori?50:95};});
  passaAZona(s.dif,1,false);assert.equal(s.dif.lasciato,fuori,'si lascia tirare lui');assert.ok(s.dif.zona.uomini.includes(fuori));
  t.players.forEach((q,i)=>{q.s=salva[i];});casi++;
}
// La zona in corso si vede nella notizia, e l'uomo che si lascia tirare è uno di quelli che tornano.
{
  const s=scena(1,3,4);passaAZona(s.dif,1,false);
  assert.equal(s.dif.zona.n,4);assert.ok(ZONE[4].includes(numero(s.dif.lasciato)),'l’uomo lasciato è fra chi torna');
  s.dif.defPlay=2;aggiornaDifesa(s.dif);assert.equal(s.dif.zona,null,'tornati in pressing la zona finisce');
  for(const [v,atteso] of [[3,3],[0,0],[9,0],[undefined,0]])assert.equal(validaSchema({...copiaSchema('arco'),zona:v}).zona,atteso,'la strategia salvata tiene la zona');
  casi+=2;
}
// UOMO IN MENO: cinque difensori raccolti davanti alla porta (fotogrammi di Serbia–Italia: 4,5 m); esce solo chi ha la palla dalla sua parte.
for(const dir of [1,-1]){
  const larghezze=[];
  for(let k=0;k<6;k++){
    const s=scena(dir,3,0,2),{att,dif,gx}=s;Object.assign(dif.players[6],{excluded:true,exclUntil:G.time+18});
    const uomini=att.players.filter(q=>!q.isGK);uomini.forEach((q,i)=>Object.assign(q,{x:gx-dir*FORM_UP[i+1][0],z:FORM_UP[i+1][1]*dir}));
    const h=uomini[k];passa(h);const cinque=dif.players.filter(q=>!q.isGK&&!q.excluded);assert.equal(cinque.length,5);
    for(let i=0;i<240;i++){G.time+=dt;for(const p of cinque){const tg=markTarget(p),l=Math.hypot(tg.x-p.x,tg.z-p.z)||1,m=Math.min(1,l/.8);movePlayer(p,(tg.x-p.x)/l*m,(tg.z-p.z)/l*m,false,dt);}}
    const zz=cinque.map(p=>p.z),largo=Math.max(...zz)-Math.min(...zz),esterno=Math.abs(h.z)>3.4;larghezze.push(largo);
    assert.ok(largo<(esterno?6.6:4.8),`raccolti ${esterno?'con la palla all’esterno':'con la palla ai 5 metri o sul palo'} (${k+1}, verso ${dir}: ${largo.toFixed(1)} m)`);
    assert.ok(cinque.filter(p=>Math.abs(p.x-ownGoalX(dif))<5.2).length===5,'tutti e cinque davanti alla porta');
    const m=Math.min(...cinque.map(p=>dist(p,h)));assert.ok(m<1.8,`chi ha la palla è comunque affrontato (${k+1}, verso ${dir}: ${m.toFixed(2)})`);casi++;
  }
}
console.log(`Zone del manuale: ${casi} casi passati`);
