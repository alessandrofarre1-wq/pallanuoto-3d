import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as numeri from '../src/situazione-numerica.js';
import * as taratura from '../src/taratura.js';
import { braccioMuro } from '../src/muro.js';
import { muroFintaVista } from '../src/grafica/finta-vista.js';

// Esegue le funzioni reali senza avviare scena, audio o browser. Gli import
// della UI sono sostituiti dai soli confini necessari a queste scene di gioco.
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
    bersaglioAiuto:()=>null,pianoAttacco:()=>({chiusura:2}),liberoDavanti:()=>false,
    aggiornaScivolo:()=>{},attesaScivolo:()=>false,chiamaScivolo:()=>{},daScivolo:()=>false,scivoloServibile:()=>null,targetScivolo:()=>null,
    sorpresoDalloScivolo:()=>false,scivoloDi:()=>null,scivoloPrecede:()=>false,suFianco:()=>false,      // v2.13: qui nessuno scivola di fianco (scivolo-fianco.js)
    resetEntrantiCambio:()=>{},acquaLibera:()=>null,      // v1.77: qui contano i posti dello schema; l'acqua libera intorno ha la sua prova (attacco-v177)
    laneClear:()=>true,openness:()=>3,dueControDue:()=>null,anticipaInAcqua:()=>null,puntoPresaAcqua:()=>null,      // v1.82: hanno le loro prove
    aggiornaStacco:()=>{},targetStacco:()=>null,daStacco:()=>false,staccoServibile:()=>null,scartoComputer:()=>null,      // v1.84: tests/gesti-acqua-v184.mjs
    aggiornaSmarcamento:()=>{},targetSmarcamento:()=>null,doppio:()=>null,dentroDoppio:()=>null,postoDoppio:()=>null,schemaControDifesa:()=>false,avanzaControZona:()=>null,      // v1.83: tests/attacco-difese-v183.mjs
    E:taratura.ENTRATE_REATTIVE,SP:taratura.SCHEMI_PRESSING,M:taratura.MOVIMENTI_ATTACCO,RA:taratura.RITMO_ATTACCO};
  const nomiEntrate=['aggiornaEntrate','appoggioPerSchema','attesaEntrata','attesaSchema','schemaDovuto','segnaSchema',
    'centroAttacco','destinatarioEntrata','occupanteAttacco','occupaPosti','postoAttacco','postoCentro','preparaEntrata',
    'preparaBloccoAutomatico','preparazioneBlocco','ricezioneAla','targetEntrata','posizioneLetta'];
  const E=carica('entrate',nomiEntrate,confini);
  Object.assign(confini,E,{centroTarget:p=>({x:12.5*p.team.dir-p.team.dir*2.6,z:0}),
    anticipoTarget:()=>({x:1,z:2}),paloCoperto:h=>Math.sign(h.z)||h.team.dir});
  const A=carica('ia',['manUp','manDown','paritaPiena','uomoDi','markTarget','attackTarget','startCut',
    'aggiornaSchemi','blockR','muroSu','assegnaPostiRipartenza','vantaggioAttacco'],confini);
  return {t,o,teams,game,ball,E,A,confini};
}
const posa=teams=>teams.flatMap(t=>t.players.map(p=>[p.x,p.z,p.fx,p.fz,p.vx,p.vz]));
function escludi(t,indici){for(const i of indici)t.players[i].excluded=true;}
const casi=[
  [[],[],6,6],[[],[3],6,5],[[3],[],5,6],[[1],[6],5,5],
  [[1,2],[5,6],4,4],[[],[2,5],6,4],[[2,5],[],4,6],[[3],[2,5],5,4],[[2,5],[3],4,5]
];
for(const dir of [1,-1])for(const [nostri,loro,n,a] of casi){
  const {t,o,A,confini,teams}=scena(dir);
  escludi(t,nostri);escludi(o,loro);
  const prima=posa(teams),ctrl=confini.ctrl,s=numeri.situazioneNumerica(t,o);
  assert.equal(s.propri,n);assert.equal(s.avversari,a);assert.equal(s.scarto,n-a);
  assert.equal(s.paritaPiena,n===6&&a===6);assert.equal(s.paritaRidotta,n===a&&n<6);
  assert.equal(A.manUp(t),n>a);assert.equal(A.manDown(t),n<a);
  assert.equal(A.manUp(o),a>n);assert.equal(A.manDown(o),a<n);
  assert.equal(A.paritaPiena(t),n===6&&a===6);
  assert.deepEqual(posa(teams),prima);assert.equal(confini.ctrl,ctrl);
}

for(const dir of [1,-1])for(const [nostri,loro,n,a] of casi){
  const {t,o,ball,game,confini}=scena(dir);
  const S=carica('statistiche',['stat','tipoDiTiro','apriAzione','azioneAperta','aggiornaAzione',
    'annullaAzione','registraEspulsione','registraRigore'],confini);
  escludi(t,nostri);escludi(o,loro);game.possT=0;
  const tiratore=t.players[4];
  assert.equal(S.tipoDiTiro(tiratore,ball),n>a?'superiorita':'perimetro',`categoria tiro ${n}v${a}, verso ${dir}`);
  S.apriAzione(t);
  assert.equal(S.azioneAperta().tipo,n>a?'superiorita':'parita',`categoria azione ${n}v${a}`);
  game.time+=7;S.aggiornaAzione(.5);
  assert.equal(S.stat.squadre[o.idx].difesa[2],n===a?.5:0,'tempo difesa solo con pari effettivi');
  // La precedenza del rigore resta anche con un vantaggio effettivo.
  game.penalty=tiratore;
  assert.equal(S.tipoDiTiro(tiratore,ball),'rigore');
  S.annullaAzione();S.apriAzione(t);assert.equal(S.azioneAperta(),null);
  // Il denominatore storico continua a registrare ogni esclusione.
  S.registraEspulsione(o.players[3]);assert.equal(S.stat.squadre[t.idx].superiorita,1);
  // Integrazione PR89: i motivi restano disponibili insieme alle categorie
  // corrette per gli effettivi; il conteggio storico non viene sostituito.
  const difesa=S.stat.squadre[o.idx],attacco=S.stat.squadre[t.idx];
  assert.equal(difesa.espMotivi.contrasto,1);
  S.registraEspulsione(o.players[3],'centro','interferenza');
  assert.equal(attacco.superiorita,2);assert.equal(difesa.espCentro,1);
  assert.equal(difesa.espMotivi.interferenza,1);
  S.registraRigore(t,'tiro da dietro');assert.equal(attacco.rigori,1);
  assert.equal(attacco.rigMotivi['tiro da dietro'],1);
  const d=o.players[1],h=t.players[4];d.fx=-dir;
  for(const mano of ['D','S']){
    h.mano=mano;h.z=(mano==='D'?-dir:dir)*3;
    assert.equal(braccioMuro(d,h),n>a?(mano==='D'?'S':'D'):mano,
      `braccio ${mano}, ${n}v${a}, verso ${dir}`);
  }
}

// Riserve fuori dalla formazione; chi esce è ancora in acqua. Un portiere
// escluso non altera questo conteggio dei soli giocatori di movimento.
{
  const {t,o}=scena();t.rosa=[{isGK:false,excluded:false}];
  t.players[2].uscendo=true;
  assert.equal(numeri.effettivi(t),6);
  t.players[0].excluded=true;assert.equal(numeri.effettivi(t),6);
  assert.equal(numeri.situazioneNumerica(t,o).paritaPiena,true);
  t.players[3].excluded=true;assert.equal(numeri.effettivi(t),5);
  t.players[3].excluded=false;assert.equal(numeri.effettivi(t),6);
}

for(const dir of [1,-1])for(const ridotti of [1,2]){
  const {t,o,teams,A,E,game,ball,confini}=scena(dir),ctrl=confini.ctrl;
  // Inizializza le consegne reali prima delle espulsioni simultanee.
  for(const d of t.players)A.uomoDi(d);
  const originari=[...t.accoppiamenti.uomini];
  escludi(t,ridotti===1?[6]:[5,6]);escludi(o,ridotti===1?[6]:[3,6]);
  const vivi=t.players.filter(p=>!p.isGK&&!p.excluded),prima=posa(teams);
  const conservati=vivi.filter(d=>!originari[d.i].excluded);
  const pura=numeri.riparaAccoppiamenti(t,o,originari,ctrl);
  assert.notEqual(pura,originari);
  for(const d of conservati)assert.equal(pura[d.i],originari[d.i]);
  for(const d of vivi)assert.equal(pura[d.i].excluded,false);
  assert.equal(new Set(pura.slice(1)).size,6,'la mappa resta uno a uno anche per gli esclusi');
  assert.equal(originari[1],o.players[6],'la funzione pura non modifica la mappa passata');
  for(const d of vivi){
    assert.equal(A.uomoDi(d),pura[d.i]);
    const target=A.markTarget(d);assert.ok(Number.isFinite(target.x)&&Number.isFinite(target.z));
  }
  assert.equal(t.posti,undefined,'5v5/4v4 non attivano la zona da inferiorità');
  ball.kind='shot';assert.equal(A.blockR(vivi[0]),.6,'nessun raggio da inferiorità in parità ridotta');ball.kind=null;
  const mappaViva=[...t.accoppiamenti.uomini];
  const rngPrima=casuali;
  A.aggiornaSchemi(t);
  assert.equal(casuali,rngPrima,'la parità ridotta non sorteggia un taglio da 6v6');
  assert.equal(t.schemaStato.entrata,t.schema.entrata,'il preset è conservato, non eseguito in parità ridotta');assert.ok(!t.uomo);
  assert.equal(A.startCut(vivi.find(p=>p!==ball.holder&&p!==ctrl),true),false);
  assert.equal(A.assegnaPostiRipartenza(t),false);
  const slots=vivi.map(E.postoAttacco);
  assert.equal(new Set(slots).size,vivi.length);
  assert.equal(new Set(t.occupantiAttacco).size,7,'nessun atleta duplicato per riempire il sesto posto');
  const targets=vivi.map(A.attackTarget);
  assert.ok(targets.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
  assert.equal(new Set(targets.map(p=>`${p.x},${p.z}`)).size,vivi.length);
  assert.deepEqual(posa(teams),prima,'solo obiettivi: nessun teletrasporto');assert.equal(confini.ctrl,ctrl);
  // Al rientro di una sola squadra il vantaggio cambia nel verso corretto.
  for(const p of t.players)p.excluded=false;
  assert.equal(A.manUp(t),true);assert.equal(A.manDown(o),true);
  for(const p of o.players)p.excluded=false;
  assert.equal(A.paritaPiena(t),true);assert.equal(A.manUp(t),false);assert.equal(A.manDown(o),false);
  for(const d of t.players)A.uomoDi(d);
  for(const d of conservati)assert.equal(t.accoppiamenti.uomini[d.i],mappaViva[d.i]);
  assert.equal(new Set(t.accoppiamenti.uomini.slice(1)).size,6,'rientro senza doppie marcature');
  assert.equal(confini.ctrl,ctrl);assert.equal(game.time,20);
}

// Una consegna viva, anche se duplicata da una scena esterna, non viene
// riscritta per ottimizzare tutta la difesa: si ripara soltanto l'escluso.
{
  const {t,o}=scena(),mappa=t.players.map(p=>o.players[C.MARK[p.i]]);
  mappa[2]=mappa[3];
  assert.equal(numeri.riparaAccoppiamenti(t,o,mappa),mappa);
}

for(const dir of [1,-1]){
  const {t,o,teams,A,ball,confini}=scena(dir),prima=posa(teams),ctrl=confini.ctrl;
  escludi(o,[2,5]);
  A.aggiornaSchemi(t);
  const attacco=t.players.filter(p=>!p.isGK).map(A.attackTarget);
  const difesa=o.players.filter(p=>!p.isGK&&!p.excluded).map(A.markTarget);
  assert.equal(attacco.length,6);assert.equal(difesa.length,4);
  assert.ok([...attacco,...difesa].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
  assert.equal(o.posti.size,4,'6v4 usa solo i quattro difensori vivi nei posti esistenti');
  assert.equal(o.postiAssegnati.size,4);
  ball.kind='shot';assert.equal(A.blockR(o.players[1]),.85);
  assert.deepEqual(posa(teams),prima);assert.equal(confini.ctrl,ctrl);
}

for(const dir of [1,-1]){
  const {t,o,teams,A,confini}=scena(dir),ctrl=confini.ctrl;
  for(const d of t.players)A.uomoDi(d);
  const originari=[...t.accoppiamenti.uomini];
  escludi(t,[5,6]);escludi(o,[5,6]);
  assert.equal(originari[ctrl.i].excluded,true);
  const prima=posa(teams);
  for(const d of t.players.filter(p=>!p.isGK&&!p.excluded))A.uomoDi(d);
  assert.equal(t.accoppiamenti.uomini[ctrl.i],originari[ctrl.i],
    'nessuna consegna automatica al controllato, anche quando marcava un escluso');
  assert.notEqual(t.accoppiamenti.uomini[1],originari[1],'un altro buco AI viene riparato');
  assert.equal(t.accoppiamenti.uomini[1].excluded,false);
  for(const d of t.players.filter(p=>!p.isGK&&!p.excluded&&!originari[p.i].excluded))
    assert.equal(t.accoppiamenti.uomini[d.i],originari[d.i],'gli altri accoppiamenti vivi restano');
  assert.deepEqual(posa(teams),prima);assert.equal(confini.ctrl,ctrl);
}

for(const dir of [1,-1]){
  const {t,o,A,confini}=scena(dir),ctrl=confini.ctrl;
  for(const d of t.players)A.uomoDi(d);
  const originari=[...t.accoppiamenti.uomini];
  escludi(t,[ctrl.i]);escludi(o,[6]);
  // Istante prima dell'autoswitch previsto dalle regole: l'AI non deve
  // duplicare la consegna riservata del controllato appena escluso.
  A.uomoDi(t.players[1]);
  assert.equal(t.accoppiamenti.uomini[ctrl.i],originari[ctrl.i]);
  assert.equal(new Set(t.accoppiamenti.uomini.slice(1)).size,6);
  ctrl.excluded=false;o.players[6].excluded=false;
  for(const d of t.players)A.uomoDi(d);
  assert.equal(new Set(t.accoppiamenti.uomini.slice(1)).size,6);
}

for(const dir of [1,-1]){
  const {t,o,A,teams,ball,game,confini}=scena(dir),ctrl=confini.ctrl;
  assert.equal(A.startCut(t.players[5],true),true,'il taglio resta disponibile in 6v6');
  const p=t.players[5],q=t.players[3],d=o.players[2];
  t.blocco={chi:q,su:d,entrante:p,possT:game.possT,t0:game.time,fino:game.time+2,fase:'blocco'};
  escludi(t,[6]);escludi(o,[6]);
  A.aggiornaSchemi(t);
  assert.equal(t.blocco,null);assert.equal(p.cut,null,'un taglio già avviato termina passando a 5v5');
  const h=t.players[2];ball.holder=h;ball.x=h.x;ball.z=h.z;
  for(const x of o.players){x.x=-dir*11;x.z=-8;}
  Object.assign(d,{x:h.x+dir*.9,z:h.z,stunUntil:game.time+.5,excluded:false});
  const prima=posa(teams);
  assert.equal(A.muroSu(h),null,'nessun muro durante una finta riuscita');
  d.stunUntil=game.time;assert.equal(A.muroSu(h),d,'muro nuovamente disponibile allo scadere dello stun');
  d.excluded=true;assert.equal(A.muroSu(h),null);d.excluded=false;
  d.isGK=true;assert.equal(A.muroSu(h),null);d.isGK=false;
  // La fisica consente ancora il contatto a chi nuota via o guarda di lato:
  // nessuna nuova soglia tattica o geometrica viene introdotta qui.
  d.uscendo=true;d.fx=dir;assert.equal(A.muroSu(h),d);d.uscendo=false;d.fx=-dir;
  d.z=h.z+1.71;assert.equal(A.muroSu(h),null,'raggio esistente conservato');
  d.z=h.z;d.x=h.x-dir*.31;assert.equal(A.muroSu(h),null,'linea esistente conservata');
  d.x=h.x+dir*.9;
  assert.deepEqual(posa(teams),prima);assert.equal(confini.ctrl,ctrl);
}
console.log('PASS numeri/muro v1.06: entrambi i versi, 6v6/6v5/5v5/4v4/6v4/5v4, rientri, slot, controllo e stun.');

// Il preset resta una scelta persistente: in parità ridotta l'esecuzione
// attende, ma il rientro nello stesso possesso non deve cancellarne il taglio.
for(const dir of [1,-1]){
  const {t,o,A,game}=scena(dir);
  t.schema={...t.schema,entrata:5};
  escludi(t,[6]);escludi(o,[6]);
  const prima=casuali;A.aggiornaSchemi(t);
  assert.equal(t.schemaStato.entrata,5,'l’intento del preset rimane memorizzato');
  assert.equal(casuali,prima,'nessun nuovo sorteggio in 5v5');
  assert.ok(t.players.every(p=>!p.cut),'il taglio non parte senza i sei atleti');
  const stato=t.schemaStato,possT=game.possT;
  t.players[6].excluded=false;o.players[6].excluded=false;
  A.aggiornaSchemi(t);
  assert.equal(game.possT,possT);assert.equal(t.schemaStato,stato);
  assert.equal(t.schemaStato.entrata,5,'il taglio prescritto torna disponibile al rientro');
  assert.equal(A.startCut(t.players[5],true),true,'al rientro il taglio può partire davvero');
}

// La sagoma copre lo stesso palo valutato dalla fisica. La mano cambia lato
// nelle due direzioni d'attacco e il peso torna a zero senza uno scatto.
for(const dir of [-1,1]) for(const lato of [-1,1]){
  const fine=3, d={team:{dir},fx:dir,fz:0};
  assert.equal(muroFintaVista(d,2.4,0),null);
  d.fintaLato={lato,fino:fine};
  const salita=muroFintaVista(d,1.95,0), tenuta=muroFintaVista(d,2.4,0), ricaduta=muroFintaVista(d,2.95,0);
  assert.ok(salita.peso>0&&salita.peso<.25&&tenuta.peso===1&&ricaduta.peso>0&&ricaduta.peso<.25);
  assert.equal(tenuta.braccio,dir*lato);
  assert.equal(tenuta.fianco*dir,lato);
  assert.equal(muroFintaVista(d,fine,0),null);
}
