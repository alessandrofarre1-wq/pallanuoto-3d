// v1.82, passaggio in acqua. Ale: «nella pallanuoto esiste anche il passaggio in acqua in tre situazioni»: impostazione tranquilla («ma non è
// sempre corretto»), centroboa, controfuga davanti a chi ha un vantaggio, «stando attenti a non mandarla o troppo vicina al portiere o fuori
// posizione». Moduli veri del gioco con la palla vera, senza browser. Uso: npm run passaggi-acqua
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=11;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {movePlayer,updateBall}=await import('../src/fisica.js');
const {doPass}=await import('../src/tiri.js');
const {occupanteAttacco}=await import('../src/entrate.js');
const {anticipaInAcqua,chiLanciareInAcqua,impostazioneCalma,puntoInCorsa,puntoPresaAcqua}=await import('../src/passaggio-acqua.js');
const {azzeraGara}=await import('../src/azzera-gara.js');
const {ACQUA}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const dt=1/60,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);let casi=0;
// posti dell'attacco schierato: [metri dalla porta, di lato]; il numero è la posizione
const POSTI={1:[2.2,5.4],2:[5.5,4.4],3:[7,0],4:[5.5,-4.4],5:[2.2,-5.4],6:[2.6,0]};
function pulisci(dir,uomo){
  const [A,D]=teams;A.dir=dir;D.dir=-dir;setCtrl(null);
  Object.assign(G,{state:'play',time:G.time+60,period:1,clock:200,shot:24,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:A,possT:G.time+40,autoplay:!uomo,fermoFallo:null,rimessaLaterale:null,liberoT:0,sfida:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:uomo&&t===A,contro:null,occupantiAttacco:null,entrataAzione:null,rotazioneCentro:null,blocco:null,uomo:null,dueDue:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===A?8.5:-8.5,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,stunUntil:0,pressatoUntil:0,freeThrow:false,fakeUntil:0,girata:null});}
  return {A,D,gx:goalX(A)};
}
function schierato(dir,uomo,stretta=1.05){
  const s=pulisci(dir,uomo),{A,D,gx}=s,n={};
  for(const k of [1,2,3,4,5,6]){const q=occupanteAttacco(A,[0,2,4,6,5,3,1][k]);n[k]=q;Object.assign(q,{x:gx-dir*POSTI[k][0],z:POSTI[k][1]*dir});}
  Object.assign(A.players[0],{x:-gx+dir,z:0});Object.assign(D.players[0],{x:gx-dir*.6,z:0});
  D.players.filter(q=>!q.isGK).forEach((o,i)=>{const a=n[i+1],l=Math.hypot(gx-a.x,a.z)||1;Object.assign(o,{x:a.x+(gx-a.x)/l*stretta,z:a.z-a.z/l*stretta,marca:a});});
  return {...s,n};
}
const tieni=p=>{giveBall(p);B.holdTime=.9;};      // la tiene da un po': ritmo tranquillo
// la palla viaggia davvero: tutti fermi tranne chi la aspetta, che le va incontro (oppure «muovi» decide)
function segui(m,muovi=null,max=5){
  const r={tocco:null,preso:null,altezza:null,chi:null};
  for(let t=0;t<max;t+=dt){
    G.time+=dt;
    if(B.state==='flight'){ const q=puntoPresaAcqua()||{x:B.tx,z:B.tz};
      for(const p of muovi||[m]){const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);movePlayer(p,l>.15?dx/l:0,l>.15?dz/l:0,true,dt);} }
    updateBall(dt);
    if(r.tocco===null&&B.sullAcqua?.toccata) r.tocco=t;
    if(B.state==='held'){ r.preso=t; r.chi=B.holder; r.altezza=B.raccordoPresa?.y??0; return r; }
    if(B.state==='free'){ r.libera=t; return r; }
  }
  return r;
}
for(const dir of [1,-1]){
  // 1) IMPOSTAZIONE TRANQUILLA: dal 3 al 2 con tempo davanti la palla cade sull'acqua e il compagno la prende da lì.
  { const {A,n}=schierato(dir,true),p=n[3],m=n[2];Object.assign(p,{x:p.x-dir*1.2});D_lontano(p,1.6);tieni(p);
    assert.ok(impostazioneCalma(p,m),'con tempo e senza nessuno addosso si può passare in acqua');
    doPass(p,m);assert.equal(B.sullAcqua?.modo,'calma','il passaggio va in acqua');assert.equal(B.tipoPassaggio,'acqua');
    const r=segui(m);assert.ok(r.chi===m,'la prende chi la aspettava');assert.ok(r.tocco!==null&&r.tocco<=r.preso&&r.altezza<.25,`presa dall'acqua, non in volo (${r.altezza?.toFixed(2)} m)`);
    assert.ok(!B.sullAcqua,'poi è una palla normale');assert.ok(!m.alVolo,'dall’acqua niente tiro al volo');casi++; }
  // ... «ma non è sempre corretto»: alla mano quando il tempo stringe, sotto pressione, con l'uomo in più o se chi riceve può tirare subito
  const mano=(nome,cambia)=>{const s=schierato(dir,true),p=s.n[3];Object.assign(p,{x:p.x-dir*1.2});D_lontano(p,1.6);let m=s.n[2];tieni(p);m=cambia(s,p,m)||m;assert.ok(!impostazioneCalma(p,m),`${nome}: alla mano`);doPass(p,m);assert.ok(!B.sullAcqua,`${nome}: la palla vola alla mano`);casi++;};
  mano('di prima intenzione',()=>{B.holdTime=.2;});
  mano('avversario vicino alla linea',(s,p,m)=>{Object.assign(s.D.players.find(o=>o.marca===s.n[5]),{x:(p.x+m.x)/2+dir*.45,z:(p.z+m.z)/2});});
  mano('ultimi secondi',()=>{G.shot=8;});
  mano('uomo addosso a chi passa',(s,p)=>{Object.assign(s.D.players.find(o=>o.marca===s.n[3]),{x:p.x+dir*.7,z:p.z});});
  mano('uomo in più',s=>{s.D.players.find(o=>o.marca===s.n[5]).excluded=true;G.shot=17;});
  mano('compagno libero di tirare',(s,p,m)=>{D_lontano(m,2.6);Object.assign(m,{x:s.gx-dir*5,z:2.4*dir});});
  mano('compagno che nuota',(s,p,m)=>{m.vx=dir*1.8;});
  // Il computer lo sceglie qualche volta, non sempre
  { let acqua=0;const N=120;for(let i=0;i<N;i++){const s=schierato(dir,false),p=s.n[3];Object.assign(p,{x:p.x-dir*1.2});D_lontano(p,1.6);tieni(p);doPass(p,s.n[2]);if(B.sullAcqua)acqua++;}
    assert.ok(acqua/N>ACQUA.calma.volte-.18&&acqua/N<ACQUA.calma.volte+.18,`il computer in acqua ${acqua} volte su ${N}`);casi++; }
  // 2) CENTROBOA marcato: la palla scende sull'acqua davanti a lui, dalla parte di chi passa. L'errore del passaggio è vero: si guarda su 20
  { let presi=0;for(let i=0;i<20;i++){const {n,D}=schierato(dir,true,.8),p=n[i%2?2:4],m=n[6];Object.assign(D.players.find(o=>o.marca===p),{x:p.x-dir,z:p.z+Math.sign(p.z)*1.4});Object.assign(D.players.find(o=>o.marca===m),{x:m.x+dir*.75,z:0});giveBall(p);doPass(p,m);
      assert.equal(B.sullAcqua?.modo,'boa','al centroboa marcato la palla va in acqua');
      const r=segui(m);if(r.chi===m){presi++;assert.ok(r.tocco!==null&&r.altezza<.25,'e la prende dall’acqua');}}
    assert.ok(presi>=16,`il centroboa la prende ${presi} volte su 20`);casi++; }
  // 3) CONTROFUGA: il portiere vede chi ha un vantaggio e gliela mette davanti
  const fuga=(avanti=9,inseguitore=3.2,z=3)=>{const s=pulisci(dir,false),{A,D,gx}=s,p=A.players[0],m=A.players[4];
    Object.assign(p,{x:-gx+dir*.8,z:0});Object.assign(m,{x:gx-dir*avanti,z:z*dir,vx:dir*2,oriz:1,fx:dir});Object.assign(D.players[2],{x:m.x-dir*inseguitore,z:m.z,vx:dir*2,oriz:1,fx:dir});
    Object.assign(D.players[0],{x:gx-dir*.8,z:0,fx:-dir});A.contro={t0:G.time,fino:G.time+9,schema:'base'};G.possT=G.time-1.5;giveBall(p);return {...s,p,m};};
  { const {p,m,gx,D}=fuga(13.5),q=puntoInCorsa(p,m);
    assert.ok(q,'davanti a chi è scappato');assert.ok(chiLanciareInAcqua(p)===m);
    assert.ok((q.x-m.x)*dir>=ACQUA.corsa.poco*.7&&q.L<=ACQUA.corsa.avanti,`più avanti di dove si trova (${q.L.toFixed(1)} m)`);
    assert.ok(Math.abs(gx-q.x)>=ACQUA.corsa.porta,'mai vicino al portiere');
    doPass(p,m);assert.equal(B.sullAcqua?.modo,'corsa');
    const r=segui(m,[m,D.players[2],D.players[0]]);assert.ok(r.chi===m,'ci arriva lui, non chi insegue né il portiere');assert.ok(Math.abs(m.x-gx)<13.5-3,'e intanto ha guadagnato acqua');casi++; }
  { // v1.91: nuota disteso finché la prende; prima si raddrizzava all'arrivo e la palla gli scivolava via davanti
    const {p,m}=fuga(13.5);p.team.players.forEach(q=>q.team.human=false);doPass(p,m);B.cambioLato=true;let lento=9,seduto=1;
    for(let t=0;t<5&&B.state==='flight';t+=dt){G.time+=dt;const q=puntoPresaAcqua(),dx=q.x-m.x,dz=q.z-m.z,l=Math.hypot(dx,dz);movePlayer(m,l>.15?dx/l:0,l>.15?dz/l:0,true,dt);updateBall(dt);if(t>.5&&l>.3){lento=Math.min(lento,Math.hypot(m.vx,m.vz));seduto=Math.min(seduto,m.oriz);}}
    assert.ok(B.holder===m&&lento>1.9&&seduto>.9,`nuota sulla palla (minimo ${lento.toFixed(2)} m/s, disteso ${seduto.toFixed(2)})`);casi++; }
  { const {p,m,D,gx}=fuga(13.5);Object.assign(D.players[3],{x:gx-dir*6.5,z:2.4*dir});assert.ok(!puntoInCorsa(p,m),'un difensore davanti: nessun vantaggio, niente lancio');casi++; }
  { const {p,m}=fuga(13.5,1.2);assert.ok(!puntoInCorsa(p,m),'chi insegue a portata di braccio: niente vantaggio');casi++; }
  { const {p,m}=fuga(5);assert.ok(!puntoInCorsa(p,m),'troppo vicino alla porta: la prenderebbe il portiere');casi++; }
  { const {p,m}=fuga(13.5);m.vx=-dir;assert.ok(!puntoInCorsa(p,m),'chi torna indietro non ha vantaggio');casi++; }
  { // il portiere avversario già fuori accorcia o toglie il lancio
    const {p,m,D,gx}=fuga(13.5),lungo=puntoInCorsa(p,m).L;Object.assign(D.players[0],{x:gx-dir*4.5,z:2*dir});const q=puntoInCorsa(p,m);assert.ok(!q||q.L<lungo,'con il portiere fuori la palla è più corta o non parte');casi++; }
  // Dopo il tocco la palla è di chi arriva prima
  { const {n,D}=schierato(dir,true),p=n[3],m=n[2],ladro=D.players.find(o=>o.marca===m);Object.assign(p,{x:p.x-dir*1.2});D_lontano(p,1.6);tieni(p);doPass(p,m);assert.ok(B.sullAcqua);
    const {x,z}=puntoPresaAcqua();Object.assign(m,{x:m.x+dir*2.4,z:m.z});let r=null;for(let t=0;t<4&&B.state==='flight';t+=dt){G.time+=dt;if(B.sullAcqua?.toccata)Object.assign(ladro,{x:B.x,z:B.z+.3});updateBall(dt);}
    assert.ok(B.holder===ladro,'l’avversario che ci arriva prima la ruba');assert.ok(Number.isFinite(x+z)&&r===null);casi++; }
  { const {n}=schierato(dir,true),p=n[3],m=n[2];Object.assign(p,{x:p.x-dir*1.2});D_lontano(p,1.6);tieni(p);doPass(p,m);for(const t of teams)for(const q of t.players)Object.assign(q,{x:-11*dir,z:q.z>0?9:-9});
    const r=segui(m,[],7);assert.ok(r.libera>1,'se nessuno ci va diventa una palla vagante');casi++; }
}
// chi difende ci va solo se ci arriva prima
{ const {n,D}=schierato(1,true),p=n[3],m=n[2];Object.assign(p,{x:p.x-1.2});D_lontano(p,1.6);tieni(p);doPass(p,m);B.sullAcqua.toccata=true;const o=D.players.find(q=>q.marca===m);
  Object.assign(o,{x:B.x+.5,z:B.z});assert.ok(anticipaInAcqua(o)?.sprint,'più vicino di chi la aspetta: ci va');Object.assign(o,{x:B.x+9,z:B.z});assert.ok(!anticipaInAcqua(o),'più lontano: resta sul suo uomo');casi+=2; }
{ schierato(1,true);B.sullAcqua={modo:'calma',volo:1,toccata:true};teams[0].dueDue={viva:true,calc:0};azzeraGara();assert.ok(!B.sullAcqua&&!teams[0].dueDue,'una gara nuova non ricorda niente');casi++; }
console.log(`PASS passaggi in acqua: ${casi} casi (impostazione, centroboa, controfuga, chi arriva prima la prende)`);
function D_lontano(q,d){ const D=q.team===teams[0]?teams[1]:teams[0],gx=goalX(q.team); for(const o of D.players)if(!o.isGK&&dist(o,q)<d){const l=Math.hypot(gx-q.x,q.z)||1;Object.assign(o,{x:q.x+(gx-q.x)/l*(d+.1),z:q.z-q.z/l*(d+.1)});} }
