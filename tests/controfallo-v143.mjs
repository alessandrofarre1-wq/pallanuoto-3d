// La suite rimesse-v072 carica i moduli della partita con input neutro e senza disegno.
// Qui la spinta nasce da updateFight e la restituzione avanza con il normale update.
import assert from 'node:assert/strict';
import {ball, game, teams, setCtrl, ctrl, allPlayers, fight} from '../src/stato.js';
import {dist, HW, SHOT_CLOCK} from '../src/costanti.js';
import {giveBall, contrasto, controfalloTiroLibero} from '../src/regole.js';
import {centroAttacco} from '../src/entrate.js';
import {boaDef, updateFight} from '../src/lotta.js';
import {update} from '../src/partita.js';
import {launch} from '../src/tiri.js';
import {updateBall} from '../src/fisica.js';
import {aggiornaSchemi} from '../src/ia.js';
import {eventi} from '../src/cronaca.js';
import {inp} from '../src/input.js';
import {CONTROFALLO} from '../src/taratura.js';

const dt=1/60;
const punto=p=>({x:p.x,z:p.z});
const puntoPalla=()=>({x:ball.x,y:ball.y,z:ball.z});
const distanzaPalla=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const centra=(p,x,z)=>Object.assign(p,{x,z,vx:0,vz:0,stunUntil:0,act:null,cut:null});
export function provaControfalli(prepara,numeroCasuale){
 const misure=[];
 function scena(dir,conPalla,opzione,idxAttacco){
  const {att,dif,gk}=prepara(dir,1,idxAttacco);
  att.human=att===teams[0];dif.human=dif===teams[0];
  const boa=centroAttacco(att),marcatore=boaDef(att),portatore=conPalla?boa:att.players[2];
  const oltre=dif.players.find(p=>p!==gk&&p!==marcatore);
  const terzo=dif.players.find(p=>p!==gk&&p!==marcatore&&p!==oltre);
  for(const t of teams){
   t.cambio=null;t.coda=[];t.blocco=null;t.prossimoControllo=Infinity;
   for(const p of t.players)centra(p,dir*(t===dif?5.8:2.5),-6+2*p.i);
  }
  centra(att.players[0],-dir*11.8,0);
  centra(boa,dir*9.7,.70);centra(marcatore,dir*9.1,.75);
  Object.assign(boa,{fx:-dir,fz:0,girata:null,turnedUntil:0});
  for(const p of allPlayers)p.spintaCentroVista=null;
  centra(gk,dir*(opzione==='recupero'?7.2:11.8),.05);
  if(!conPalla)centra(portatore,dir*4.4,-4.5);
  centra(oltre,dir*(conPalla?8.82:4.7),conPalla?.78:-4.3);
  if(opzione==='compagno')centra(terzo,dir*10.4,1.35);
  giveBall(portatore);
  Object.assign(ball,{x:portatore.x-dir*.16,y:.64,z:portatore.z+.22,holdTime:.75});
  Object.assign(fight,{boa,def:marcatore,possT:game.possT,holdT:.8,decT:10,foamT:1});
  setCtrl(att.human?portatore:oltre);
  return {att,dif,gk,boa,marcatore,portatore,oltre,terzo};
 }
 function fischia(dir,conPalla,opzione,idxAttacco){
  // L'estrazione determina il fischio, non la scelta del ricevente o la sua nuotata.
  // Una fascia di estrazioni include la spinta anche se cambiano i valori degli atleti.
  for(let bin=1;bin<=320;bin++){
   const s=scena(dir,conPalla,opzione,idxAttacco),origine=puntoPalla(),atleti=allPlayers.map(punto);
   numeroCasuale(bin/8192);updateFight(dt);numeroCasuale(.999);
   if(eventi.some(e=>e.tipo==='fallo'&&e.testo==='Fallo in attacco'&&e.p===s.boa)){
    const evento=eventi.findLast(e=>e.tipo==='fallo');
    assert.equal(evento.dettaglio,`il centroboa ha spinto il #${s.marcatore.num}${conPalla?'':' lontano dalla palla'}`);
    assert.ok(s.boa.spintaCentroVista?.altro===s.marcatore&&s.marcatore.spintaCentroVista?.altro===s.boa,'il gesto riguarda solo i due protagonisti');
    return {s,origine,atleti,bin};
   }
  }
  assert.fail('Nessuna spinta del centroboa nel duello '+JSON.stringify([dir,conPalla,opzione,idxAttacco]));
 }
 function fischiaBlocco(s,dir){
   const entrante=s.att.players[4];
   entrante.cut={x:dir*10,z:2};
   s.att.blocco={chi:s.boa,su:s.marcatore,entrante,fase:'blocco',fatto:false,
    possT:game.possT,t0:game.time,fino:game.time+2,punto:punto(s.boa),via:punto(entrante),ux:dir,uz:0};
   s.boa.contactT=s.marcatore.contactT=.2;s.boa.vx=-dir*1.1;
   numeroCasuale(.001);aggiornaSchemi(s.att);numeroCasuale(.999);
   assert.ok(eventi.some(e=>e.tipo==='fallo'&&e.dettaglio===`blocco in movimento sul #${s.marcatore.num} lontano dalla palla`&&e.p===s.boa),'fallo dal contatto del bloccante');
   assert.ok(!s.boa.spintaCentroVista&&!s.marcatore.spintaCentroVista,'il blocco non riproduce il gesto della spinta');
 }
 function verifica(dir,conPalla,opzione,idxAttacco,blocco=false){
  let s,origine,atleti,bin;
  if(blocco){
   s=scena(dir,conPalla,opzione,idxAttacco);origine=puntoPalla();atleti=allPlayers.map(punto);
   fischiaBlocco(s,dir);
  }else ({s,origine,atleti,bin}=fischia(dir,conPalla,opzione,idxAttacco));
  const {dif,gk,boa,portatore,oltre,marcatore}=s, nome=[dir,conPalla?'con palla':'fuori palla',opzione,blocco?'blocco':'duello',bin??''].join(' ').trim();
  const pallaAlFischio=puntoPalla(),r=game.rimessaLaterale;
  // v1.50 (Ale): raccoglie il difensore più vicino alla palla al fischio e la passa a chi ha subito il fallo, che batte
  const vicino=dif.players.filter(p=>!p.excluded).reduce((a,p)=>!a||distanzaPalla({...p,y:pallaAlFischio.y},pallaAlFischio)<distanzaPalla({...a,y:pallaAlFischio.y},pallaAlFischio)?p:a,null);
  assert.equal(game.state,'stop',nome);
  assert.equal(r?.tipo,'controfallo',nome+' ripresa dopo il controfallo');
  assert.ok(r.origine===portatore,nome+' restituisce chi aveva realmente la palla');
  assert.deepEqual(punto(r.punto),punto(boa),nome+' punto del fallo');
  assert.ok(distanzaPalla(pallaAlFischio,origine)<.01,nome+' la palla non salta al fischio');
  assert.deepEqual(allPlayers.map(punto),atleti,nome+' nessun corpo spostato al fischio');
  assert.ok(ball.holder?.team!==dif,nome+' difesa ancora senza palla');
  assert.ok(r.raccoglitore===vicino,nome+' raccoglie il difensore più vicino alla palla');
  // v2.33 (Ale: «la palla venga passata principalmente al portiere»): batte chi raccoglie, passandola al portiere; lontano da lui la batte chi ha subito il fallo
  const batte=dist(gk,r.punto)<=CONTROFALLO.portiere?gk:marcatore;
  assert.ok(r.battitore===batte,nome+' la palla va al portiere, che è vicino');
  assert.ok(!ball.holder,nome+' l\'attaccante lascia la palla al fischio');
  const puntoFallo=punto(r.punto),clock=game.clock,eff=game.time,shot=game.shot;
  const libero=dif.players.find(p=>p!==gk&&p!==vicino&&p!==marcatore);
  if(dif.human)setCtrl(libero);
  const guida=opzione==='portiere'&&dif.human,zIniziale=libero.z;
  let raccolta=null;
  if(guida)inp.z=.9;
  const fasi=new Set();let frame=0,passoPalla=0,passoCorpi=0,scatto;
  while(game.state==='stop'&&frame++<1200){
   const b=puntoPalla(),q=allPlayers.map(punto);fasi.add(r.fase);update(dt);
   passoPalla=Math.max(passoPalla,distanzaPalla(b,ball));
   for(const [i,p] of allPlayers.entries())if(dist(p,q[i])>passoCorpi){
    passoCorpi=dist(p,q[i]);scatto={n:p.num,ruolo:p.i,frame,da:q[i],a:punto(p)};
   }
   assert.equal(game.clock,clock,nome+' cronometro partita');
   assert.equal(game.time,eff,nome+' tempo effettivo');
   if(game.state==='stop'){
    assert.equal(game.shot,shot,nome+' cronometro azione fermo');
    assert.ok(!ball.holder,nome+' nessuna presa anticipata');
    if(guida&&frame===24)assert.ok(ctrl===libero&&libero.z>zIniziale+.08,nome+' la levetta sposta il difensore selezionato');
    if(!raccolta&&r.lanciatore){raccolta=punto(ball);assert.ok(r.lanciatore===vicino&&dist(vicino,ball)<.6,nome+' raccolta a contatto');}
   }
   assert.deepEqual(punto(r.punto),puntoFallo,nome+' punto della rimessa fissato al fischio');
  }
  inp.z=0;
  assert.equal(game.state,'play',nome+' torna in gioco');
  assert.ok(ball.holder?.team===dif,nome+' squadra giusta');
  assert.ok(game.possTeam===dif,nome+' possesso');
  assert.ok(ball.holder===r.battitore,nome+' batte il giocatore che riceve');
  assert.equal(ball.holder.freeThrow,!r.lanciatore,nome+' il passaggio al portiere è già la battuta');
  assert.ok((ball.holder.x-puntoFallo.x)*dif.dir<=1e-5,nome+' battuta sul punto o dietro');
  assert.ok(dist(ball.holder,ball)<.8,nome+' contatto reale alla ripresa');
  assert.equal(game.shot,SHOT_CLOCK,nome+' possesso nuovo');
  assert.ok(dif.contro?.schema,nome+' la controfuga cominciata al fischio continua (v2.33)');
  assert.ok(frame>1&&passoPalla<.48&&passoCorpi<.16,nome+' nessun trasferimento in un fotogramma '+JSON.stringify([frame,passoPalla,passoCorpi,scatto]));
  if(vicino!==batte)assert.ok(raccolta&&fasi.has('prepara')&&fasi.has('volo'),nome+' il più vicino passa a chi batte');
  else assert.ok(!r.lanciatore,nome+' il più vicino è chi batte: raccoglie e batte lui');
  if(!conPalla)assert.ok(fasi.has('volo')&&dist(origine,puntoFallo)>5,nome+' il pallone attraversa la vasca');
  update(dt);
  assert.ok(game.clock<clock&&game.time>eff,nome+' i cronometri ripartono');
  if(dif.human)assert.ok(ctrl===ball.holder,nome+' controllo al battitore umano');
  misure.push({dir,caso:nome,estrazione:bin,raccoglie:r.raccoglitore.num,riceve:r.battitore.num,portiere:r.battitore.isGK,secondi:+(frame*dt).toFixed(2),maxPalla:+passoPalla.toFixed(3),maxCorpi:+passoCorpi.toFixed(3)});
 }
 // v1.50: senza un difensore che ha subito il fallo (controfallo sul tiro libero) il più vicino passa direttamente al portiere
 function alPortiere(dir){
  const s=scena(dir,false,'portiere',1),{dif,gk,portatore,oltre}=s;
  const pallaAlFischio=puntoPalla();
  assert.ok(controfalloTiroLibero(portatore));
  const r=game.rimessaLaterale,nome=dir+' controfallo al portiere';
  const vicino=dif.players.filter(p=>!p.excluded).reduce((a,p)=>!a||dist(p,pallaAlFischio)<dist(a,pallaAlFischio)?p:a,null);
  assert.ok(vicino===oltre&&r.raccoglitore===oltre,nome+' raccoglie il difensore vicino');
  assert.ok(r.battitore===gk,nome+' batte il portiere');
  const fasi=new Set();let frame=0,passo=0;
  while(game.state==='stop'&&frame++<1800){const b=puntoPalla();fasi.add(r.fase);update(dt);passo=Math.max(passo,distanzaPalla(b,ball));}
  assert.equal(game.state,'play',nome+' torna in gioco');
  assert.ok(fasi.has('raccogli')&&fasi.has('prepara')&&fasi.has('volo'),nome+' raccolta e passaggio al portiere');
  assert.ok(ball.holder===gk&&!gk.freeThrow&&game.possTeam===dif,nome+' il portiere riceve a gioco aperto');
  assert.ok(passo<.48,nome+' nessun salto della palla');
  misure.push({dir,caso:nome,raccoglie:oltre.num,riceve:gk.num,secondi:+(frame*dt).toFixed(2),maxPalla:+passo.toFixed(3)});
 }
 function passaggioInVolo(dir){
  const s=scena(dir,false,'compagno',1),p=s.portatore,fuori=dir>0;
  centra(p,dir*6,dir*(fuori?HW-1.1:4.2));p.ballW=[p.x,.58,p.z];
  launch(p,dir*6.4,.36,dir*(fuori?HW+1.15:6),.33,'pass',0);
  updateBall(dt);assert.equal(ball.state,'flight');assert.equal(ball.holder,null);
  const a=puntoPalla(),vel=[ball.vx,ball.vy,ball.vz],clock=game.clock,eff=game.time;
  fischiaBlocco(s,dir);
  const r=game.rimessaLaterale,shot=game.shot;
  assert.equal(r?.tipo,'controfallo');assert.equal(r.origine,null);
  assert.deepEqual(puntoPalla(),a,'il fischio non sposta il passaggio in volo');
  assert.deepEqual([ball.vx,ball.vy,ball.vz],vel,'conserva la velocità effettiva del lancio');
  let massimaZ=Math.abs(ball.z),presa=null,primaPresa=null,passo=0,frame=0;
  while(game.state==='stop'&&frame++<1800){
   const b=puntoPalla();update(dt);
   massimaZ=Math.max(massimaZ,Math.abs(ball.z));passo=Math.max(passo,distanzaPalla(b,ball));
   if(frame===1)assert.ok((ball.x-a.x)*vel[0]+(ball.z-a.z)*vel[2]>0,'il pallone prosegue nello stesso verso');
   // v1.50: il passaggio prosegue; lo ripassa solo il difensore più vicino al fischio, dopo averlo raccolto
   if(!primaPresa&&r.lanciatore){primaPresa=punto(ball);assert.ok(r.lanciatore===r.raccoglitore&&dist(r.raccoglitore,ball)<.6,'raccolta solo a contatto');}
   assert.ok(primaPresa||!r.gesto&&!r.lancio,'nessuna battuta prima della raccolta');
   assert.equal(game.time,eff);assert.equal(game.clock,clock);
   if(game.state==='stop'){assert.equal(game.shot,shot);assert.equal(ball.holder,null);}
   if(!presa&&r.raccolta){
    presa=punto(ball);assert.ok(dist(r.battitore,ball)<.6,'raccolta solo a contatto');
    primaPresa??=presa;
    assert.ok((primaPresa.x-r.punto.x)*s.dif.dir>.3,'recupero oltre il punto di battuta');
   }
  }
  assert.equal(game.state,'play','si torna a giocare dopo il recupero del passaggio');
  assert.ok(presa&&passo<.48);
  assert.equal(massimaZ>HW+.1,fuori,'attraversamento della corda osservato');
  assert.ok(ball.holder===r.battitore&&ball.holder.freeThrow===!r.lanciatore);
  assert.ok((ball.holder.x-r.punto.x)*s.dif.dir<=1e-5&&Math.abs(ball.holder.z)<HW-.19);
  assert.equal(game.shot,SHOT_CLOCK);assert.ok(s.dif.contro?.schema);
  misure.push({dir,caso:fuori?'passaggio oltre la corda':'passaggio in vasca',secondi:+(frame*dt).toFixed(2),maxPalla:+passo.toFixed(3),maxZ:+massimaZ.toFixed(2)});
 }
 for(const dir of [-1,1]){
  verifica(dir,false,'portiere',1);
  verifica(dir,true,'compagno',0);
  verifica(dir,false,'recupero',1,true);
  alPortiere(dir);
  passaggioInVolo(dir);
  const {boa,marcatore,dif}=scena(dir,true,'compagno',1);
  centra(marcatore,boa.x,boa.z+.65);marcatore.tackleCD=0;marcatore.colpi=[];
  numeroCasuale(.000001);const esito=contrasto(marcatore,boa);numeroCasuale(.999);
  assert.equal(esito,'rubata');assert.ok(ball.holder===marcatore);
  assert.equal(game.state,'play');assert.equal(game.rimessaLaterale?.tipo,undefined);
  assert.ok(game.possTeam===dif);assert.equal(marcatore.freeThrow,false);
 }
 console.log('PASS controfalli e rubate in gioco, due direzioni:',JSON.stringify(misure));
}
