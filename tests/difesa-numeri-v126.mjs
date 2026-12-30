import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as numeri from '../src/situazione-numerica.js';
import * as taratura from '../src/taratura.js';

// v1.26 (punti 06 e 07): difesa con due uomini in meno e letture della difesa alla pari, sulle funzioni vere del gioco.
// Esegue le funzioni reali senza avviare scena, audio o browser.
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
let casuali=0;
function scena(dir=1){
  const game={state:'play',time:20,possT:19,period:1,clock:80,shot:20,autoplay:false};
  const teams=[{idx:0,dir,human:true},{idx:1,dir:-dir,human:true}];
  for(const t of teams){
    Object.assign(t,{schema:Q.SCHEMI_PRESET[1],defPlay:2,atkPlay:0});
    t.players=Array.from({length:7},(_,i)=>({i,uid:t.idx*10+i,team:t,isGK:i===0,excluded:false,uscendo:false,
      x:t.dir*(i===0?-11.8:12.5-C.FORM[i][0]),z:i===0?0:C.FORM[i][1]*t.dir,
      fx:t.dir,fz:0,vx:0,vz:0,stunUntil:0,stamina:1,mano:'D',s:{dif:70},st:{def:1}}));
    for(const p of t.players){p.lagX=p.x;p.lagZ=p.z;}
  }
  const [t,o]=teams,ball={state:'held',holder:t.players[2],x:t.players[2].x,z:t.players[2].z,kind:null};
  game.possTeam=t;
  const confini={...C,...taratura,...Q,...U,...numeri,game,ball,teams,ctrl:t.players[4],fight:{active:false},
    trovaUomo:U.trova,sceltiUomo:U.scelti,
    other:a=>teams[1-a.idx],goalX:a=>12.5*a.dir,ownGoalX:a=>-12.5*a.dir,
    rnd:()=>{casuali++;return .99;},notifica:()=>{},coperturaCambio:()=>null,
    bersaglioAiuto:()=>null,tornaAZona:()=>false,pianoAttacco:()=>({chiusura:2}),liberoDavanti:()=>false,
    resetEntrantiCambio:()=>{},laneClear:()=>true,openness:()=>3,
    aggiornaScivolo:()=>{},attesaScivolo:()=>false,chiamaScivolo:()=>{},daScivolo:()=>false,scivoloServibile:()=>null,targetScivolo:()=>null,
    sorpresoDalloScivolo:()=>false,scivoloDi:()=>null,scivoloPrecede:()=>false,suFianco:()=>false,      // v2.13: qui nessuno scivola di fianco (scivolo-fianco.js)
    E:taratura.ENTRATE_REATTIVE,SP:taratura.SCHEMI_PRESSING,M:taratura.MOVIMENTI_ATTACCO,RA:taratura.RITMO_ATTACCO};
  const nomiEntrate=['aggiornaEntrate','appoggioPerSchema','attesaEntrata','attesaSchema','schemaDovuto','segnaSchema',
    'centroAttacco','destinatarioEntrata','occupanteAttacco','occupaPosti','postoAttacco','postoCentro','preparaEntrata',
    'preparaBloccoAutomatico','preparazioneBlocco','ricezioneAla','targetEntrata','posizioneLetta'];
  const E=carica('entrate',nomiEntrate,confini);
  Object.assign(confini,E,{centroTarget:p=>({x:12.5*p.team.dir-p.team.dir*2.6,z:0}),
    anticipoTarget:()=>({x:1,z:2}),paloCoperto:h=>Math.sign(h.z)||h.team.dir});
  const A=carica('ia',['manUp','manDown','paritaPiena','uomoDi','markTarget','attackTarget','startCut',
    'aggiornaSchemi','blockR','muroSu','assegnaPostiRipartenza','vantaggioAttacco','attesaSuperiorita'],confini);
  return {t,o,teams,game,ball,E,A,confini};
}

function escludi(t,indici){for(const i of indici)t.players[i].excluded=true;}
// Porta il quartetto difensivo al suo posto come farebbe il nuoto, a piccoli passi verso il bersaglio.
function assesta(A,dif,passi=40){
  for(let k=0;k<passi;k++)for(const d of dif){const m=A.markTarget(d);d.x+=(m.x-d.x)*.25;d.z+=(m.z-d.z)*.25;d.lagX=d.x;d.lagZ=d.z;}
}
const vicino=(dif,a)=>Math.min(...dif.map(d=>Math.hypot(d.x-a.x,d.z-a.z)));

// 6 contro 4 (e 5 contro 4): prima la difesa a quattro prendeva i primi quattro posti di quella a cinque e lasciava sempre scoperto
// il lato sinistro, compreso chi aveva la palla all'ala. Ora quadrato davanti alla porta che scivola: portatore chiuso da qualunque
// posto del 4-2, i due pali vicini a un difensore, nessun difensore sopra un altro.
for(const dir of [1,-1])for(const fuoriNostri of [[],[4]])for(let i=1;i<=6;i++){
  const {t,o,A,ball}=scena(dir),gx=12.5*dir;
  escludi(t,fuoriNostri);escludi(o,[2,5]);
  for(const p of t.players)if(!p.isGK){const f=C.FORM_UP[p.i];p.x=gx-dir*f[0];p.z=f[1]*dir;p.lagX=p.x;p.lagZ=p.z;}
  const h=t.players[i];if(h.excluded)continue;
  ball.holder=h;ball.x=h.x;ball.z=h.z;
  const dif=o.players.filter(p=>!p.isGK&&!p.excluded);assert.equal(dif.length,4);
  assesta(A,dif);
  const caso=`${6-fuoriNostri.length}v4, palla al posto ${i}, verso ${dir}`;
  assert.ok(vicino(dif,h)<1.7,`portatore chiuso: ${caso} (${vicino(dif,h).toFixed(2)} m)`);
  for(const pi of [1,6])if(!t.players[pi].excluded)
    assert.ok(vicino(dif,t.players[pi])<1.8,`palo ${pi} coperto: ${caso} (${vicino(dif,t.players[pi]).toFixed(2)} m)`);
  for(const [k,d] of dif.entries())for(const e of dif.slice(k+1))
    assert.ok(Math.hypot(d.x-e.x,d.z-e.z)>0.9,`due difensori uno sopra l'altro: ${caso}`);
  for(const d of dif)assert.ok(Math.abs(d.x-gx)>1.2&&Math.abs(d.x-gx)<6.5,`difensore fuori dal quadrato: ${caso}`);
}

// 6 contro 3: triangolo (due bassi sui pali, uno alto sul tiratore centrale), senza buchi né sovrapposizioni.
for(const dir of [1,-1])for(let i=1;i<=6;i++){
  const {t,o,A,ball}=scena(dir),gx=12.5*dir;
  escludi(o,[2,4,5]);
  for(const p of t.players)if(!p.isGK){const f=C.FORM_UP[p.i];p.x=gx-dir*f[0];p.z=f[1]*dir;p.lagX=p.x;p.lagZ=p.z;}
  const h=t.players[i];ball.holder=h;ball.x=h.x;ball.z=h.z;
  const dif=o.players.filter(p=>!p.isGK&&!p.excluded);assert.equal(dif.length,3);
  assesta(A,dif);
  for(const [k,d] of dif.entries())for(const e of dif.slice(k+1))
    assert.ok(Math.hypot(d.x-e.x,d.z-e.z)>0.9,`6v3: due difensori uno sopra l'altro (palla al posto ${i}, verso ${dir})`);
  assert.ok(vicino(dif,h)<2.6,`6v3: portatore lasciato del tutto (palla al posto ${i}, verso ${dir}, ${vicino(dif,h).toFixed(2)} m)`);
}

// v2.72: il coordinamento usa anche i compagni attorno a chi gioca (difesa-intorno.js): anche qui il modulo vero, con i suoi numeri.
const intorno=confini=>({INTORNO:taratura.INTORNO,...carica('difesa-intorno',['disponiIntorno'],{...confini,dist:C.dist,N:taratura.INTORNO})});

// Falso centro (punto 06): esce dal centro un non specialista marcato dal difensore forte ed entra il centroboa vero, marcato da uno più
// debole. Se il forte è ancora vicino a chi entra i due difensori si scambiano gli uomini; se è tardi il forte aiuta sul centro (M)
// senza cambiare uomo. Su un'uscita del centroboa vero, o tra difensori di pari forza, nessuno scambio.
function scenaCentro(dir,{forteVicino=true,rovescia=false,difDebole=70,esceLontano=false}={}){
  const sc=scena(dir),{t,o,A,ball,game,confini}=sc,gx=12.5*dir;
  const D=carica('difesa-coordinata',['coordinaDifesa','bersaglioAiuto'],{...C,...confini,clamp:C.clamp,dist:C.dist,
    ...intorno(confini),C:taratura.DIFESA_COORDINATA,F:taratura.FALSO_CENTRO,R:taratura.RIENTRO_SCAMBI,specialistaBoa:p=>p.i===1});
  const metti=(p,d,z,vx=0,vz=0)=>Object.assign(p,{x:gx-dir*d,z:z*dir,vx:vx*-dir,vz:vz*dir});
  for(const p of t.players)if(!p.isGK){const f=C.FORM[p.i];metti(p,f[0],f[1]);}
  const [esce,entra]=rovescia?[t.players[1],t.players[6]]:[t.players[6],t.players[1]];
  if(esceLontano)metti(esce,4.6,3,0.5,0.6);else metti(esce,2.6,0.3,0,0.8);
  metti(entra,3.6,-1.6,-0.6,0.8);
  const h=t.players[4];ball.holder=h;ball.x=h.x;ball.z=h.z;
  for(const d of o.players)A.uomoDi(d);
  // forte (Difesa 85) su chi esce, debole su chi entra; ognuno tra il suo uomo e la porta
  const forte=o.players[6],debole=o.players[1];
  o.accoppiamenti.uomini=o.players.map((d,i)=>i===0?null:t.players[i]);
  o.accoppiamenti.uomini[6]=esce;o.accoppiamenti.uomini[1]=entra;
  for(const d of o.players)if(!d.isGK){const u=o.accoppiamenti.uomini[d.i];Object.assign(d,{x:u.x+dir*.8,z:u.z,vx:0,vz:0,s:{dif:70}});d.lagX=u.x;d.lagZ=u.z;}
  forte.s={dif:85};debole.s={dif:difDebole};
  Object.assign(forte,forteVicino?{x:gx-dir*2.2,z:0}:esceLontano?{x:gx-dir*3.9,z:2.6*dir}:{x:gx-dir*1.9,z:1.6*dir});
  Object.assign(debole,{x:gx-dir*3.9,z:-1.9*dir});
  const coordina=()=>D.coordinaDifesa(o,{uomoDi:A.uomoDi,centro:entra,palla:h,trans:false,rallenta:null,
    leggiCentro:()=>({ricevibile:false}),cambio:()=>null,aiuti:null});
  return {...sc,game,forte,debole,esce,entra,coordina};
}
for(const dir of [1,-1]){
  {const {o,A,forte,debole,esce,entra,coordina}=scenaCentro(dir);
    coordina();
    assert.ok(A.uomoDi(forte)===entra,`falso centro letto in tempo: il forte prende il centroboa vero (verso ${dir})`);
    assert.ok(A.uomoDi(debole)===esce,`falso centro: il debole prende chi esce (verso ${dir})`);
    assert.ok(o.falsiCambi===1&&o.aiutoStato===null,`falso centro: un solo scambio e nessun aiuto (verso ${dir})`);
    const uomini=o.accoppiamenti.uomini.slice(1);assert.equal(new Set(uomini).size,6,'nessun doppione dopo lo scambio');}
  {const {o,A,forte,debole,esce,entra,coordina}=scenaCentro(dir,{forteVicino:false,esceLontano:true});
    coordina();
    assert.ok(A.uomoDi(forte)===esce&&A.uomoDi(debole)===entra,`falso centro tardi: nessuno scambio (verso ${dir})`);
    assert.ok(o.aiutoStato?.p===forte&&o.aiutoStato.q===entra&&o.aiutoStato.tipo==='M',
      `falso centro tardi: il forte aiuta sul centro a M (verso ${dir})`);}
  {// tardi, ma chi è uscito è ancora a meno di 5 m dalla porta: il forte non lo lascia
    const {o,A,forte,esce,coordina}=scenaCentro(dir,{forteVicino:false});
    coordina();
    assert.ok(o.falsoCentro&&A.uomoDi(forte)===esce&&o.aiutoStato?.p!==forte,`falso centro tardi vicino alla porta: nessun aiuto (verso ${dir})`);}
  for(const opz of [{rovescia:true},{difDebole:82}]){
    const {o,A,forte,esce,coordina}=scenaCentro(dir,opz);
    coordina();
    assert.ok(A.uomoDi(forte)===esce,`nessuno scambio con ${JSON.stringify(opz)} (verso ${dir})`);
    assert.ok(!o.falsiCambi&&!o.falsoCentro,`nessuna lettura di falso centro con ${JSON.stringify(opz)}`);
  }
}

// Centroboa che ha battuto il suo uomo (punto 06): contro l'attacco schierato il raddoppio arriva anche da chi marca il punto a 7 m
// (prima solo oltre 7,5 m, quindi spesso da nessuno); mentre l'attacco arriva in ripartenza il punto non si lascia. Se la palla ce l'ha proprio il punto, il suo marcatore non lo lascia.
function scenaBattuto(dir,portatore,contro=false){
  const sc=scena(dir),{t,o,A,ball,confini}=sc,gx=12.5*dir;
  const D=carica('difesa-coordinata',['coordinaDifesa'],{...C,...confini,clamp:C.clamp,dist:C.dist,
    ...intorno(confini),C:taratura.DIFESA_COORDINATA,F:taratura.FALSO_CENTRO,R:taratura.RIENTRO_SCAMBI,specialistaBoa:p=>p.i===1});
  const metti=(p,d,z)=>Object.assign(p,{x:gx-dir*d,z:z*dir,vx:0,vz:0});
  for(const p of t.players)if(!p.isGK){const f=C.FORM[p.i];metti(p,f[0],f[1]);}
  for(const d of o.players)A.uomoDi(d);
  o.accoppiamenti.uomini=o.players.map((d,i)=>i===0?null:t.players[i]);
  for(const d of o.players)if(!d.isGK){const u=t.players[d.i];metti(d,C.FORM[d.i][0]-.8,C.FORM[d.i][1]);d.lagX=u.x;d.lagZ=u.z;}
  metti(o.players[1],4.4,.6);
  const h=t.players[portatore];ball.holder=h;ball.x=h.x;ball.z=h.z;t.contro=contro?{ordinati:true}:null;
  D.coordinaDifesa(o,{uomoDi:A.uomoDi,centro:t.players[1],palla:h,trans:false,rallenta:null,
    leggiCentro:()=>({ricevibile:true}),cambio:()=>null,aiuti:null});
  return {o,t};
}
for(const dir of [1,-1]){
  {const {o,t}=scenaBattuto(dir,4);
    assert.ok(o.aiutoStato?.p===o.players[6]&&o.aiutoStato.q===t.players[1]&&o.aiutoStato.tipo==='raddoppio',
      `centroboa battuto: raddoppia il marcatore del punto (verso ${dir})`);}
  {const {o}=scenaBattuto(dir,4,true);
    assert.ok(o.aiutoStato?.p!==o.players[6],`attacco ancora in ripartenza: il marcatore del punto resta sul suo uomo (verso ${dir})`);}
  {const {o}=scenaBattuto(dir,6);
    assert.ok(o.aiutoStato?.p!==o.players[6],`palla al punto: il suo marcatore non lo lascia (verso ${dir})`);}
}

// Con due uomini in più il tiro pulito si cerca dopo SUPERIORITA.doppia secondi; con uno solo restano i 7 s del 6 contro 5.
for(const [nostri,loro,attesa] of [[[],[3],taratura.SUPERIORITA.pronta],[[],[2,5],taratura.SUPERIORITA.doppia],
  [[4],[2,5],taratura.SUPERIORITA.pronta],[[],[2,4,5],taratura.SUPERIORITA.doppia]]){
  const {t,o,A}=scena(1);escludi(t,nostri);escludi(o,loro);
  assert.equal(A.attesaSuperiorita(t),attesa,`attesa del tiro in ${6-nostri.length}v${6-loro.length}`);
}
assert.ok(taratura.SUPERIORITA.doppia<taratura.SUPERIORITA.pronta);

console.log('PASS difesa e numeri v1.26: 6v4/5v4 a quadrato, 6v3 a triangolo, falso centro in tempo e tardi, aiuto sul centroboa battuto, tiro prima nel 6v4, entrambi i versi.');
