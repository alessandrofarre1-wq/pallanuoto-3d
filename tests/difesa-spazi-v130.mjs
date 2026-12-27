import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as numeri from '../src/situazione-numerica.js';
import * as taratura from '../src/taratura.js';

// v1.30 (Ale 18/12: «non bisogna inseguire la palla ma sapere dove la palla andrà per chiudere gli spazi ... tagliare rispetto alla
// diagonale immaginaria tra l'attaccante e la porta»; «i raddoppi non funzionano bene ... entrambi i giocatori che marcano 1 e 2 si
// mettono a rincorrere 1, tra l'altro lasciando 2 libero»; «soluzione definitiva alle ammucchiate»; «i 3 metri vanno bene»).
// Sulle funzioni vere del gioco, senza scena né browser: 1. chi marca l'uomo che porta palla verso la porta taglia sulla diagonale
// uomo-porta invece di seguirlo in scia (lo vede partire dopo MARCATURA.reazione s); senza palla si marca come prima; 2. il raddoppio
// lo fa uno solo, chi marca l'uomo meno pericoloso, mai il centroboa né il portatore, tra la palla e la porta, e finisce quando la palla
// cambia mano; 3. in parità chi non fa lo schema resta a 3 m da chi ha la palla.
function carica(file,nomi,confini){
  const sorgente=readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8')
    .replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'')
    .replace(/\bexport (?=(?:function|const|let|class)\b)/g,'');
  return vm.runInNewContext(`(function(){${sorgente}\nreturn {${nomi.join(',')}};})()`,confini,{filename:file+'.js'});
}
const C=carica('costanti',['FORM','FORM_UP','MARK','DEF_DOWN','DEF_DOWN3','DEF_DOWN4','GW','HW','clamp','dist'],{window:{}});
const Q=carica('schemi',['schemaSquadra','numeroPosizione','SCHEMI_PRESET'],C);
const U=carica('uomo-in-piu',['postiUomo','postiUomoDi','ePalo','perimetroUomo','avanzaUomo','avviaUomo',
  'SCELTI_COMPUTER','trova','scelti'],{...C,...taratura});
function scena(dir=1,portatore=2){
  const game={state:'play',time:20,possT:19,period:1,clock:80,shot:20,autoplay:false};
  const teams=[{idx:0,dir,human:true},{idx:1,dir:-dir,human:true}];
  for(const t of teams){
    Object.assign(t,{schema:Q.SCHEMI_PRESET[1],defPlay:2,atkPlay:0});
    t.players=Array.from({length:7},(_,i)=>({i,uid:t.idx*10+i,team:t,isGK:i===0,excluded:false,uscendo:false,
      x:t.dir*(i===0?-11.8:12.5-C.FORM[i][0]),z:i===0?0:C.FORM[i][1]*t.dir,
      fx:t.dir,fz:0,vx:0,vz:0,stunUntil:0,stamina:1,mano:'D',s:{dif:70},st:{def:1}}));
  }
  const [t,o]=teams,gx=12.5*dir;
  const h=t.players[portatore],ball={state:'held',holder:h,x:h.x,z:h.z,kind:null};
  game.possTeam=t;
  const confini={...C,...taratura,...Q,...U,...numeri,game,ball,teams,ctrl:null,fight:{active:false},
    trovaUomo:U.trova,sceltiUomo:U.scelti,
    other:a=>teams[1-a.idx],goalX:a=>12.5*a.dir,ownGoalX:a=>-12.5*a.dir,
    rnd:()=>.99,notifica:()=>{},coperturaCambio:()=>null,bersaglioAiuto:()=>null,pianoAttacco:()=>({chiusura:2}),
    liberoDavanti:()=>false,resetEntrantiCambio:()=>{},laneClear:()=>true,openness:()=>3,
    aggiornaScivolo:()=>{},attesaScivolo:()=>false,chiamaScivolo:()=>{},daScivolo:()=>false,scivoloServibile:()=>null,targetScivolo:()=>null,
    sorpresoDalloScivolo:()=>false,scivoloDi:()=>null,scivoloPrecede:()=>false,suFianco:()=>false,      // v2.12: qui nessuno scivola di fianco (scivolo-fianco.js)
    centroAttacco:a=>a.players[1],postoAttacco:p=>p.i,inSchema:()=>false,posizioneLetta:()=>null,riferimentoPalla:()=>ball,
    anticipoTarget:()=>({x:gx-dir*2,z:0}),paloCoperto:q=>Math.sign(q.z)||q.team.dir};
  const A=carica('ia',['paritaPiena','uomoDi','markTarget','raddoppioAttivo','sceltaRaddoppio','spaziaAttacco','contropiede'],confini);
  // i difensori al loro posto (accoppiamenti da MARK), tra il proprio uomo e la porta
  for(const d of o.players)if(!d.isGK){const u=A.uomoDi(d);d.x=u.x+dir*.8;d.z=u.z*.95;d.lagX=u.x;d.lagZ=u.z;}
  const marcatore=a=>o.players.find(d=>!d.isGK&&A.uomoDi(d)===a);
  return {t,o,game,ball,A,confini,gx,h,marcatore};
}
const dGoal=(q,gx)=>Math.hypot(gx-q.x,q.z);
// distanza dalla retta che va dall'attaccante al centro della porta
const dRetta=(q,a,gx)=>{const dx=gx-a.x,dz=-a.z,l=Math.hypot(dx,dz);return Math.abs((q.x-a.x)*dz-(q.z-a.z)*dx)/l;};

// 1. Diagonale. L'attaccante in posizione 2 con la palla nuota verso la porta a 1,6 m/s (il suo marcatore lo legge in ritardo, come
// in partita); il marcatore è finito dietro di lui. Prima il punto d'arrivo era l'uomo in ritardo più 0,8 m: inseguiva in scia. Ora va
// sulla diagonale uomo-porta, più vicino alla porta dell'uomo. Senza palla (un'entrata) si marca come prima, sul lato porta. Fermo,
// resta la marcatura di prima (tra l'uomo e la porta).
for(const dir of [1,-1])for(const conPalla of [true,false]){
  const {t,game,ball,A,gx,marcatore}=scena(dir,conPalla?2:4),a=t.players[2],d=marcatore(a);
  const ux=(gx-a.x)/dGoal(a,gx),uz=-a.z/dGoal(a,gx);
  // il difensore 0,6 m dietro l'uomo e 0,4 m di lato; il suo riferimento (lagX, lagZ: come lo vede lui, partita.js) è in ritardo
  // di mezzo metro. Il nuoto lo vede partire dopo MARCATURA.reazione s: prima marca come sempre
  Object.assign(a,{vx:ux*1.6,vz:uz*1.6});
  Object.assign(d,{x:a.x-ux*.6-uz*.4,z:a.z-uz*.6+ux*.4,lagX:a.x-ux*.5,lagZ:a.z-uz*.5});
  const caso=`${conPalla?'con':'senza'} palla, verso ${dir}`,m0=A.markTarget(d);
  assert.ok(!m0.nuota,`diagonale ${caso}: appena l'uomo parte il marcatore non lo ha ancora visto`);
  game.time+=taratura.MARCATURA.reazione+0.05;
  const m=A.markTarget(d);
  if(conPalla){
    assert.ok(dGoal(m,gx)<dGoal(a,gx)-0.5,`diagonale ${caso}: il marcatore va più vicino alla porta dell'uomo (${dGoal(m,gx).toFixed(2)} contro ${dGoal(a,gx).toFixed(2)})`);
    assert.ok(dRetta(m,a,gx)<1,`diagonale ${caso}: il punto è sulla linea uomo-porta (${dRetta(m,a,gx).toFixed(2)} m)`);
    assert.ok(m.sprint&&m.deciso,`diagonale ${caso}: ci va nuotando deciso`);
  }
  // senza palla niente taglio lungo: resta sul lato porta del suo uomo (un'entrata fatta bene può ancora guadagnare mezzo corpo)
  else assert.ok(!m.nuota&&Math.hypot(m.x-a.x,m.z-a.z)<1.3&&dGoal(m,gx)<dGoal(a,gx),`entrata senza palla ${caso}: marcatura sul lato porta, senza taglio lungo`);
  assert.ok(dGoal(m,gx)>taratura.MARCATURA.porta-0.01,`diagonale ${caso}: non entra in porta`);
  // fermo: nessun taglio, si marca tra l'uomo e la porta a meno di un metro e mezzo
  Object.assign(a,{vx:0,vz:0});Object.assign(d,{lagX:a.x,lagZ:a.z});ball.holder=conPalla?a:t.players[4];
  const f=A.markTarget(d);
  // v1.61: chi è fuori posto ci torna nuotando (Ale: «deve stare sempre tra l'attaccante e la porta»), senza scatto se l'uomo è fermo
  assert.ok(f.nuota&&!f.sprint&&Math.hypot(f.x-a.x,f.z-a.z)<1.5&&dGoal(f,gx)<dGoal(a,gx),`uomo fermo ${caso}: marcatura tra l'uomo e la porta`);
}

// 2. Raddoppio. Non raddoppia mai chi marca il portatore né chi marca il centroboa, e nemmeno chi è oltre 6,5 m: raddoppia chi marca
// l'uomo meno pericoloso fra i vicini (palla al mezzo: il marcatore del punto; palla al punto: un mezzo; palla all'ala: il mezzo dello
// stesso lato, l'unico vicino). Si mette tra la palla e la porta, dall'altra parte rispetto al marcatore del portatore (che copre il
// palo); gli altri restano sul loro uomo; quando la palla passa a un altro il raddoppiatore torna sul suo uomo.
for(const dir of [1,-1])for(const [portatore,attesi] of [[4,[6]],[5,[6]],[6,[4,5]],[2,[4]]]){
  const {t,o,game,ball,A,gx,h}=scena(dir,portatore);
  const b=A.sceltaRaddoppio(o,h),caso=`palla al ${portatore}, verso ${dir}`;
  assert.ok(b&&!b.isGK,`raddoppio ${caso}: qualcuno raddoppia`);
  const u=A.uomoDi(b);
  assert.ok(attesi.includes(u.i),`raddoppio ${caso}: raddoppia chi marca il ${attesi.join(' o il ')}, non chi marca il ${u.i}`);
  o.doubleP=b;o.doubleSu=h;o.doubleUntil=game.time+taratura.RADDOPPIO.durata;
  assert.ok(A.raddoppioAttivo(o),'raddoppio attivo');
  const m=A.markTarget(b);
  assert.ok(Math.hypot(m.x-h.x,m.z-h.z)<1.6&&dGoal(m,gx)<dGoal(h,gx),`raddoppio ${caso}: tra la palla e la porta (${dGoal(m,gx).toFixed(2)} contro ${dGoal(h,gx).toFixed(2)})`);
  const mh=o.players.find(d=>A.uomoDi(d)===h);
  assert.ok(Math.hypot(m.x-mh.x,m.z-mh.z)>0.9,`raddoppio ${caso}: non sopra il marcatore del portatore`);
  // un solo raddoppio: per gli altri difensori il punto d'arrivo resta vicino al loro uomo
  for(const d of o.players)if(!d.isGK&&d!==b&&d!==mh){const k=A.markTarget(d),w=A.uomoDi(d);
    assert.ok(Math.hypot(k.x-w.x,k.z-w.z)<3.5,`raddoppio ${caso}: ${d.i} resta sul suo uomo`);}
  // la palla cambia mano: finito, torna sul suo uomo
  ball.holder=t.players[portatore===6?4:6];
  assert.ok(!A.raddoppioAttivo(o),`raddoppio ${caso}: finisce quando la palla cambia mano`);
  const r=A.markTarget(b);
  assert.ok(Math.hypot(r.x-u.x,r.z-u.z)<Math.hypot(r.x-h.x,r.z-h.z),`raddoppio ${caso}: torna sul suo uomo`);
  // e finisce anche allo scadere del tempo
  ball.holder=h;game.time=o.doubleUntil+0.01;
  assert.ok(!A.raddoppioAttivo(o),`raddoppio ${caso}: finisce dopo ${taratura.RADDOPPIO.durata} s`);
}
{// il giocatore comandato da Ale non viene mai mandato al raddoppio, nemmeno se sarebbe il migliore
  const s=scena(1,4),b=s.A.sceltaRaddoppio(s.o,s.h);
  s.confini.ctrl=b;
  const b2=s.A.sceltaRaddoppio(s.o,s.h);
  assert.ok(b2&&b2!==b,'il giocatore comandato non viene mandato al raddoppio');
}

// 3. Spazi. In parità ad attacco schierato chi non fa lo schema non va a meno di 3 m da chi ha la palla: il suo punto d'arrivo si
// sposta. Chi taglia, chi riceve il passaggio in volo e il centroboa si avvicinano quanto serve; vicino a chi è contrastato si può
// andare per lo scarico. In superiorità niente.
for(const dir of [1,-1]){
  const {t,o,ball,A,gx,h}=scena(dir,4),p=t.players[6];
  const tg={x:h.x+dir*.8,z:h.z-dir*.9};
  const s=A.spaziaAttacco(p,tg),R=taratura.SPAZI.portatore;
  assert.ok(Math.hypot(s.x-h.x,s.z-h.z)>=R-0.05,`spazi verso ${dir}: il 6 resta a ${R} m da chi ha la palla (${Math.hypot(s.x-h.x,s.z-h.z).toFixed(2)})`);
  assert.ok(s.deciso,`spazi verso ${dir}: si allarga nuotando deciso`);
  assert.ok(!((gx-s.x)*dir<2.1&&Math.abs(s.z)<C.GW+2),`spazi verso ${dir}: non finisce nell'area`);
  // chi taglia o riceve può avvicinarsi
  p.cut={x:gx,z:0};assert.equal(A.spaziaAttacco(p,tg),tg,`spazi verso ${dir}: chi taglia non è spostato`);p.cut=null;
  ball.state='flight';ball.target=p;assert.equal(A.spaziaAttacco(p,tg),tg,`spazi verso ${dir}: chi riceve non è spostato`);
  ball.state='held';ball.target=null;
  // il centroboa tiene il suo posto; chi ha la palla contrastato può avere il compagno vicino per lo scarico
  assert.equal(A.spaziaAttacco(t.players[1],tg),tg,`spazi verso ${dir}: il centroboa non è spostato`);
  h.pressatoUntil=99;assert.equal(A.spaziaAttacco(p,tg),tg,`spazi verso ${dir}: vicino a chi è contrastato si può andare`);h.pressatoUntil=0;
  // superiorità: si gioca con le posizioni dell'uomo in più
  o.players[3].excluded=true;assert.equal(A.spaziaAttacco(p,tg),tg,`spazi verso ${dir}: in superiorità nessuno spostamento`);
  o.players[3].excluded=false;
  // lontano da tutti: nessuno spostamento
  const lontano={x:gx-dir*7.5,z:-dir*1};
  const sl=A.spaziaAttacco(t.players[6],lontano);
  assert.ok(Math.hypot(sl.x-lontano.x,sl.z-lontano.z)<0.01,`spazi verso ${dir}: nessuno spostamento se c'è già spazio`);
}

console.log('PASS difesa e spazi v1.30: marcatore sulla diagonale uomo-porta su chi porta palla (lato porta senza palla), raddoppio di uno solo dal meno pericoloso tra palla e porta, 3 m da chi ha la palla in parità, entrambi i versi.');
