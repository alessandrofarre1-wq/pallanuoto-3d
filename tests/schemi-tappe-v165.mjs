// v1.65 (Ale: «ci sono ancora pochi schemi a uomini pari … se uno schema viene chiamato nel momento giusto e si passa veramente la palla
// al giocatore smarcato, le probabilità di fare gol aumentano»). Moduli veri del gioco, senza browser: ogni schema smarca un compagno,
// la difesa che lo ha letto lo chiude più spesso, la ripetizione lo fa leggere, il bordo oro segue le regole del momento giusto.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7,fisso=null;window.__rnd=()=>{if(fisso!=null)return fisso;seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX,allPlayers}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {uomoDi,markTarget}=await import('../src/ia.js');
const E=await import('../src/entrate.js');
const C=await import('../src/chiamate-attacco.js');
const {liberatoDalloSchema,humanPassTarget,doPass}=await import('../src/tiri.js');
const {tappaAttuale}=await import('../src/schemi-tappe.js');
const {update}=await import('../src/partita.js');
const {LETTURA_SCHEMI:L,SCHEMI_PARITA:SP,TAPPE_SCHEMI:TS}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
const [att,dif]=teams,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function scena({dir=1,portatore=5,difesa=2,umano=true,seme:s=1}={}){
  seme=s*7919+13;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:Math.max(300,G.time)+60,period:1,clock:180,shot:21,passaggi:2,after:null,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,arcade:null,possTeam:att,autoplay:!umano,scattando:false});
  G.possT=G.time-6;att.human=umano;dif.human=false;
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));E.resetDisposizioneTattica(t);
    Object.assign(t,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,fugaFino:0,postiT:-1,postiAssegnati:null,rotazioneChiamate:null,giroSchemi:0,schemiPossesso:null,schemiVisti:null,
      schemaStato:{possT:G.possT,schema:t.schema,next:Infinity,entrata:0}});}
  dif.defPlay=difesa;
  for(const p of allPlayers)Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,oriz:0,stamina:.85,pf:0,pressatoUntil:0,pressatoDa:null,stunUntil:0,tackleCD:1,
    colpi:[],areaT:0,freeThrow:false,turnedUntil:0,fakeUntil:0,ricevutoInEntrata:false,ricevutoPassaggio:false,alVolo:false,shootNext:false,decideT:1,reazioneT:0,appoggio:null,fx:p.team.dir,fz:0,vx:0,vz:0});
  const r=()=>(window.__rnd()-.5)*1.2;
  for(const p of att.players){const [d,z]=p.isGK?[24.3,0]:att.schema.attacco[p.i-1];p.x=(12.5-d-(p.isGK?0:r()*.6))*dir;p.z=(z+(p.isGK?0:r()))*dir;}
  Object.assign(dif.players[0],{x:11.7*dir,z:0});E.occupanteAttacco(att,1);
  for(const d of dif.players)if(!d.isGK){const a=uomoDi(d),l=dist({x:gx,z:0},a)||1;d.x=a.x+(gx-a.x)/l*1.3;d.z=a.z-a.z/l*1.3;d.lagX=a.x;d.lagZ=a.z;}
  const h=att.players[portatore];giveBall(h);Object.assign(B,{state:'held',holder:h,x:h.x,z:h.z,holdTime:.4});setCtrl(umano?h:null);
  return {h};
}
// Parte lo schema (A, B e C con il passaggio d'appoggio già partito) e si guarda quanto spesso qualcuno resta libero almeno 0,35 s.
const PORTATORE={A:4,B:5,C:6},APRE={A:6,B:6,C:4};
function prova(tipo,letta,difesa,n){
  let liberi=0,partiti=0,passo=0;
  for(let k=0;k<n;k++){
    const {h}=scena({dir:k%2?1:-1,portatore:APRE[tipo]??[5,4][(k>>1)%2],difesa,seme:k+1});let chi=h;
    if(APRE[tipo]){
      chi=att.players[PORTATORE[tipo]];if(!E.chiamaEntrata(att,tipo))continue;
      for(let f=0;f<180&&!att.entrataAzione&&B.holder===h;f++){update(1/60);if(f%12===0&&E.passaggioChiamato(h,()=>true))doPass(h,chi);}
      if(!att.entrataAzione)continue;
    }else if(!C.chiamaAttacco(att,tipo))continue;
    partiti++;const a=att.entrataAzione;assert.ok(a?.mosse,'si muove a tappe '+tipo);a.letta=letta;let da=null,prima=allPlayers.map(p=>[p.x,p.z]);
    for(let f=0;f<60*6;f++){
      update(1/60);if(G.penalty)break;      // fallo da rigore su chi si è liberato: le regole ricollocano tutti
      for(const [i,p] of allPlayers.entries()){passo=Math.max(passo,Math.hypot(p.x-prima[i][0],p.z-prima[i][1]));prima[i]=[p.x,p.z];}
      if(G.possTeam!==att||!att.entrataAzione)break;
      if(B.holder!==chi||G.state!=='play'){da=null;continue;}      // fallo semplice: si riprende e lo schema continua
      const m=liberatoDalloSchema(chi);if(!m){da=null;continue;}
      da??=G.time;if(G.time-da>=.35){liberi++;assert.equal(humanPassTarget(chi,0,0),m,'PASSA senza levetta serve chi si è liberato '+tipo);break;}
    }
  }
  return {partiti,liberi:liberi/Math.max(1,partiti),passo};
}
// v2.58: 96 azioni per schema e non 24: con 24 il rapporto letto/non letto oscilla attorno al limite, con 240 è 0,62 nella v2.57 e 0,63 qui
const N=96,righe=[];
for(const [tipo,difesa,minimo] of [['A',2,.35],['B',2,.35],['C',2,.35],['U',2,.35],['T',2,.45],['I',2,.4],['G',2,.45],['V',1,.5]]){
  const no=prova(tipo,false,difesa,N),si=prova(tipo,true,difesa,N);righe.push({tipo,no,si});
  console.log(tipo,'parte',no.partiti,'di',N,'· libera un uomo',(no.liberi*100).toFixed(0)+'%','· se letto',(si.liberi*100).toFixed(0)+'%');
  assert.ok(no.partiti>=N*.7,'lo schema si può chiamare '+tipo);
  assert.ok(no.liberi>=minimo,`lo schema libera un compagno ${tipo}: ${no.liberi.toFixed(2)}`);
  assert.ok(no.passo<.12&&si.passo<.12,'solo nuoto, nessun salto '+tipo);
}
const media=k=>righe.reduce((n,r)=>n+r[k].liberi,0)/righe.length;
assert.ok(media('si')<media('no')*.7,`la lettura si sente: ${media('no').toFixed(2)} → ${media('si').toFixed(2)}`);

// La difesa legge: ripetere lo stesso schema conviene sempre meno, cambiarlo la rimette in dubbio.
{
  const chiama=tipo=>{const visti=dif.schemiVisti;scena({portatore:5});dif.schemiVisti=visti;fisso=.45;const ok=C.chiamaAttacco(att,tipo);fisso=null;assert.ok(ok);return att.entrataAzione.letta;};
  dif.schemiVisti=null;scena({});
  assert.equal(chiama('T'),false,'la prima volta di solito non se lo aspettano');
  const seconda=chiama('T'),terza=chiama('T');
  assert.ok(seconda&&terza,'ripetuto: letto');assert.equal(chiama('U'),false,'uno diverso li sorprende');
  assert.ok(dif.schemiVisti.length<=L.memoria);
  for(let i=0;i<L.memoria;i++)chiama(['U','I','G'][i%3]);
  assert.equal(E.quanteVolte(att,'T'),0,'dopo qualche altro schema se ne dimenticano');
}
// Chi ha letto va dove il suo uomo riceverà, dalla parte della porta e della palla; chi non ha letto lo segue.
for(const dir of [1,-1]){
  scena({dir});assert.ok(C.chiamaAttacco(att,'T'));const a=att.entrataAzione,m=a.mosse[0],d=E.difensoreEntrata(m.p);
  a.letta=true;assert.equal(E.posizioneLetta(m.p),null,'prima serve il tempo di capire');G.time+=L.reazione+.01;
  const q=m.punti.at(-1),t=markTarget(d);assert.deepEqual({x:t.x,z:t.z},{x:E.posizioneLetta(m.p).x,z:E.posizioneLetta(m.p).z});
  assert.ok(dist(t,q)<1&&dist(t,B)<dist(q,B)&&t.nuota,'davanti al punto in cui riceverà');
  a.letta=false;assert.equal(E.posizioneLetta(m.p),null);
}
// Tappe: si passa alla successiva arrivando o dopo il tempo massimo; all'ultima ci si ferma.
{
  const p={x:0,z:0},m={p,k:0,da:0,arrivo:null,punti:[{x:3,z:0,fino:2,r:.5},{x:3,z:3}]};
  assert.deepEqual(tappaAttuale(m,1),{x:3,z:0,corre:true});p.x=2.7;assert.equal(tappaAttuale(m,1.1).z,3);
  Object.assign(p,{x:3,z:2.8});assert.equal(tappaAttuale(m,2).corre,false);assert.equal(m.arrivo,2);
  const n={p:{x:0,z:0},k:0,da:0,arrivo:null,punti:[{x:3,z:0,fino:2,r:.5},{x:3,z:3}]};tappaAttuale(n,2.01);assert.equal(n.k,1,'non resta fermo ad aspettare');
}
// Il momento giusto: palla larga per U, T, I e G; in mano a chi apre per A, B e C; «taglia e torna» e il doppio centroboa solo contro la M; mai se appena visto.
for(const dir of [1,-1]){
  const giusti=(portatore,difesa)=>{scena({dir,portatore,difesa});if(portatore===6)Object.assign(att.players[6],{z:0});return Object.keys(C.CHIAMATE).filter(id=>C.momentoGiusto(att,id)).sort().join('');};
  assert.equal(giusti(5,2),'GITU');assert.equal(giusti(4,2),'CGITU');assert.equal(giusti(6,2),'AB');
  // v1.83: contro la zona «taglia e torna» fa gol 3-14 volte su 100 e non ha più il bordo oro; gli altri secondo la zona (attacco-difese-v183)
  assert.equal(giusti(6,1),'AB');assert.equal(giusti(6,3),'TVW');assert.equal(giusti(5,3),'VW');
  scena({dir,portatore:5});dif.schemiVisti=['T'];assert.equal(C.momentoGiusto(att,'T'),false,'appena visto');assert.ok(C.momentoGiusto(att,'U'));
  assert.ok(Math.abs(att.players[5].z)>=SP.dalLato);
}
// I tre bottoni: tutti gli schemi a rotazione, il blocco resta al quarto tasto, «taglia e torna» mai contro il pressing.
for(const [difesa,attesi] of [[2,'ABCGITU'],[1,'ABCGITUV']]){
  const visti=new Set();let coda=null;
  for(let k=0;k<4;k++){scena({portatore:5,difesa});att.rotazioneChiamate=coda;const tre=C.offertaChiamate(att);assert.equal(tre.length,3);tre.forEach(c=>visti.add(c.id));coda=att.rotazioneChiamate;}
  assert.equal([...visti].sort().join(''),attesi);
}
assert.ok(TS.durata<3);
console.log('PASS schemi a tappe: uomini liberati, lettura della difesa, ripetizione, momento giusto e rotazione');
