// v1.74, manuale FIN «Dentro la pallanuoto», capitolo sulla controfuga (Tafuro), con le regole World Aquatics 2026. Moduli veri del
// gioco, senza browser: chi marcava il centroboa ed è già davanti parte per primo al centro e riceve davanti alla porta; seconda linea a
// 4-5 m; la prima linea passa a fianco del difensore; sul tiro rientra chi non serve. In più il fallo tattico (art. 10.1.5): in ripartenza il
// fallo che ferma l'azione è espulsione, con lo stesso metro per il computer e per chi gioca.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema,numeroPosizione}=await import('../src/schemi.js');
const {giveBall,tackle,contropiedeAperto}=await import('../src/regole.js');
const {uomoDi,attackTarget,aiCarrier,contropiede,aperturaNonPronta,vaSullaRespinta}=await import('../src/ia.js');
const {postoAttacco}=await import('../src/entrate.js');
const {bestPassTarget}=await import('../src/tiri.js');
const {CONTROFUGA:C}=await import('../src/taratura.js');

applicaSquadre('ITA','HUN');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// posti dell'attacco che ha appena perso palla, in metri dalla porta che attaccava
const POSTI={1:[2.2,5.4],2:[5.5,4.4],3:[7.2,0],4:[5.5,-4.4],5:[2.2,-5.4],6:[2.7,0]};
// recupero del portiere: avanti = metri del marcatore del centroboa davanti a lui verso la porta da attaccare
function recupero(dir,avanti,{recupera='portiere',difesa=2}={}){
  const [A,D]=teams;A.dir=dir;D.dir=-dir;const gx=goalX(A),mia=-gx;      // A ha recuperato e attacca gx; D attaccava mia
  Object.assign(G,{state:'play',time:G.time+60,period:1,clock:180,shot:28,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:D,autoplay:true,fermoFallo:null,rimessaLaterale:null,liberoT:0});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,apre:null,occupantiAttacco:null,lasciato:null,emmeSu:null,aiutoStato:null,doubleP:null,blocco:null,chiamataAttacco:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===A?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,cut:null,charging:false,act:null,freeThrow:false,
      pressatoUntil:0,contactT:0,girata:null,turnedUntil:0,tackleCD:0,colpi:[]});}
  A.defPlay=difesa;const n={};
  for(const q of D.players)if(!q.isGK){const k=numeroPosizione(postoAttacco(q));n[k]=q;Object.assign(q,{x:mia+dir*POSTI[k][0],z:POSTI[k][1]});}
  Object.assign(A.players[0],{x:mia+dir*.6,z:0});Object.assign(D.players[0],{x:gx-dir*.7,z:0});
  for(const d of A.players)if(!d.isGK){const u=uomoDi(d);Object.assign(d,{x:u.x-dir*.8,z:u.z*.9});}
  const boa=n[6],marca=A.players.find(q=>!q.isGK&&uomoDi(q)===boa);
  Object.assign(marca,{x:boa.x+dir*avanti,z:0});
  const chi=recupera==='portiere'?A.players[0]:A.players.find(q=>!q.isGK&&uomoDi(q)===n[recupera]);
  giveBall(chi);setCtrl(null);Object.assign(B,{holdTime:.5});
  return {A,D,gx,boa,marca,chi,c:contropiede(A)};
}
let casi=0;
for(const dir of [1,-1]){
  // APERTURA AL CENTRO: solo se il marcatore è davvero davanti al centroboa. Prende il posto del 3 e scatta.
  for(const recupera of ['portiere',2]){
    const {A,gx,boa,marca,c}=recupero(dir,.95,{recupera}),caso=`(${recupera}, verso ${dir})`;
    assert.ok(c,'il recupero apre una ripartenza '+caso);
    assert.equal(c.schema,'centrale','il marcatore davanti al centroboa apre al centro '+caso);
    assert.equal(numeroPosizione(postoAttacco(marca)),3,'e prende il posto del 3 '+caso);
    assert.equal(new Set(A.occupantiAttacco).size,A.occupantiAttacco.length,'ogni posto ha un solo giocatore '+caso);
    const tg=attackTarget(marca);
    assert.ok(tg.sprint&&(tg.x-marca.x)*dir>2,'scatta subito verso la porta '+caso);
    // SECONDA LINEA: 2, 3 e 4 a 4-5 m dalla porta quando c'è il vantaggio; la prima linea ai 2 metri.
    for(const k of [2,4]){const q=A.players.find(q=>!q.isGK&&numeroPosizione(postoAttacco(q))===k);
      if(q&&q!==B.holder&&recupera!=='portiere'){const p=attackTarget(q).posto;if(p)assert.ok(Math.abs(Math.abs(gx-p.x)-C.seconda)<.8,`${k} in seconda linea ${caso}: ${Math.abs(gx-p.x).toFixed(1)}`);}}
    // Nuota senza palla finché il centroboa gli sta addosso; la riceve davanti alla porta, con lui alle spalle.
    marca.x=gx-dir*16;boa.x=gx-dir*17;
    assert.ok(aperturaNonPronta(B.holder,marca),'a 16 m con il centroboa a un metro non è il momento '+caso);
    assert.notEqual(bestPassTarget(B.holder),marca,'e nessuno gliela dà '+caso);
    marca.x=gx-dir*(C.arrivo-.5);boa.x=gx-dir*(C.arrivo+.6);
    assert.ok(!aperturaNonPronta(B.holder,marca),'davanti alla porta sì '+caso);
    marca.x=gx-dir*14;boa.x=gx-dir*(14+C.stacco+.3);Object.assign(B.holder,{x:gx-dir*13.5,z:4});
    assert.ok(!aperturaNonPronta(B.holder,marca),'e anche prima, se il centroboa si è staccato davvero '+caso);
    casi++;
  }
  for(const [avanti,difesa,perche] of [[-.9,2,'dietro al centroboa'],[.05,2,'alla sua altezza']]){
    const {c,marca}=recupero(dir,avanti,{difesa});
    assert.ok(c&&c.schema!=='centrale',`il marcatore ${perche} non è in vantaggio: aperture di sempre`);
    assert.ok(!aperturaNonPronta(B.holder,marca));casi++;
  }
  { // LA PRIMA LINEA PASSA A FIANCO del difensore fermo davanti; se lui sta già rientrando più veloce gli nuota dietro.
    const {A,D,gx}=recupero(dir,-.9);const ala=A.players.find(q=>!q.isGK&&numeroPosizione(postoAttacco(q))===1),o=D.players[3];
    for(const q of D.players)if(!q.isGK)Object.assign(q,{x:-gx+dir*3,z:-7});
    Object.assign(ala,{x:gx-dir*14,z:4*dir});Object.assign(o,{x:gx-dir*13,z:4*dir,vx:0});
    let tg=attackTarget(ala);assert.ok(Math.abs(tg.z-o.z)>=C.aggiraLato-.01&&(tg.x-ala.x)*dir>1,`cambia direzione e gli passa a fianco (verso ${dir}: ${Math.abs(tg.z-o.z).toFixed(2)})`);
    o.vx=2.3*dir;tg=attackTarget(ala);assert.ok(Math.abs(tg.z-o.z)<C.aggiraLato-.3||Math.abs(tg.x-ala.x)>3,'dietro a chi rientra veloce nuota diritto');casi++;
  }
  { // COPERTURA SUL TIRO: rientrano tutti tranne chi ha tirato e i due sulla respinta.
    const {A,gx}=recupero(dir,-.9),f=A.players.filter(q=>!q.isGK),p={1:[4,0],2:[2.6,3],3:[2.6,-3],4:[3.4,1.4],5:[6,4],6:[7,-2]};
    f.forEach((q,i)=>Object.assign(q,{x:gx-dir*p[i+1][0],z:p[i+1][1]}));
    const tira=f[0];Object.assign(B,{state:'flight',kind:'shot',daTiro:true,holder:null,shooter:tira,x:tira.x+dir,z:0,flightT:.05,rigore:null,revisioneTiro:(B.revisioneTiro||0)+1});
    const respinta=f.filter(q=>q!==tira&&vaSullaRespinta(q)),torna=f.filter(q=>q!==tira&&!respinta.includes(q));
    assert.equal(respinta.length,2,'due vanno sulla respinta');
    for(const q of torna){const tg=attackTarget(q);assert.ok(tg.sprint&&Math.abs(gx-tg.x)>12,`${q.num} comincia a rientrare (verso ${dir})`);}
    assert.ok(torna.length>=3);casi++;
  }
}
// CHI SI È BATTUTO DA SOLO IL TIRO LIBERO non può tirare, ma chiuso nell'angolo deve poter uscire e passare: prima restava fermo 7,6 s.
for(const dir of [1,-1]){
  const {A,D,gx}=recupero(dir,-.9),n={};A.contro=null;G.possT=G.time-14;G.shot=14;
  for(const q of A.players)if(!q.isGK){const k=numeroPosizione(postoAttacco(q));n[k]=q;Object.assign(q,{x:gx-dir*POSTI[k][0],z:POSTI[k][1]*dir});}
  const p=n[1];Object.assign(p,{x:gx-dir*1.6,z:6.8*dir,autobattuta:{scheda:p.scheda,numero:p.num,possT:G.possT,periodo:G.period,verificaA:0,verificata:true}});
  // un difensore addosso e gli altri sulle linee dei passaggi, a un metro e mezzo da lui
  const altri=D.players.filter(q=>!q.isGK);altri.forEach((d,i)=>{const m=[p,n[2],n[3],n[4],n[5],n[6]][i],l=dist(p,m)||1;
    Object.assign(d,m===p?{x:p.x-dir*.8,z:p.z-dir*.3}:{x:p.x+(m.x-p.x)/l*1.6,z:p.z+(m.z-p.z)/l*1.6});});
  G.possTeam=A;Object.assign(B,{state:'held',holder:p,x:p.x,z:p.z,y:.3,holdTime:3,kind:null,shooter:null});p.act=null;p.sblocco=null;
  aiCarrier(p,1/60);
  assert.ok(p.sblocco&&!p.sblocco.libero,`cerca spazio invece di restare fermo (verso ${dir})`);
  assert.ok(Math.abs(gx-p.target.x)>=2.29,`ed esce dall'angolo (${Math.abs(gx-p.target.x).toFixed(1)} m dalla linea)`);
  B.holdTime=4;p.pressatoUntil=0;altri.forEach(d=>Object.assign(d,{x:gx-dir*12,z:-7}));aiCarrier(p,1/60);
  assert.ok(p.act?.kind!=='shot','e non tira');p.autobattuta=null;casi++;
}
// FALLO TATTICO (art. 10.1.5): da dietro in ripartenza quasi sempre espulsione, di fronte raramente; uguale per computer e giocatore.
function quotaEspulsioni(opzioni,{da=-.9,eta=3,n=400}={}){
  let e=0;
  for(let i=0;i<n;i++){
    const {A,D,gx}=recupero(1,-.9,{recupera:2}),c=B.holder,d=D.players[2];
    for(const q of D.players)if(!q.isGK)Object.assign(q,{x:-gx+2,z:-7});
    Object.assign(c,{x:gx-11,z:0,fx:1,fz:0});Object.assign(d,{x:c.x+da,z:0,tackleCD:0,stunUntil:0});d.s={...d.s,dis:69.5};
    G.possT=G.time-eta;assert.equal(contropiedeAperto(c),eta<11&&A.dir===1);
    if(tackle(d,c,opzioni)==='espulsione')e++;
    d.excluded=false;
  }
  return e/n;
}
const tu=quotaEspulsioni({fallo:true}),pc=quotaEspulsioni({voluto:true,origine:'fuga'}),fronte=quotaEspulsioni({fallo:true},{da:.9}),posizionale=quotaEspulsioni({fallo:true},{eta:20});
assert.ok(tu>.5,`il fallo di chi gioca, da dietro in ripartenza, è espulsione (${tu})`);
assert.ok(Math.abs(tu-pc)<.12,`come quello del computer (${tu} e ${pc})`);
assert.ok(fronte<tu/2,`di fronte molto meno (${fronte})`);
assert.ok(posizionale<tu/2,`ad attacco schierato resta un fallo semplice quasi sempre (${posizionale})`);
console.log(`OK ripartenza v1.74: ${casi} casi. Fallo che ferma la ripartenza: da dietro ${Math.round(tu*100)}% espulsione (computer ${Math.round(pc*100)}%), di fronte ${Math.round(fronte*100)}%, ad attacco schierato ${Math.round(posizionale*100)}%`);
