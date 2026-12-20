// Il banco rimesse sostituisce solo rendering, hardware e annunci. La sirena,
// la battuta, i contatti e gli spostamenti avanzano attraverso update e Rapier.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {BRV,HL,HW,SHOT_CLOCK,dist} from '../src/costanti.js';
import {eventi} from '../src/cronaca.js';
import {P as vasca} from '../src/fisica-palla/parametri.js';
import {aiCarrier} from '../src/ia.js';
import {updateBall} from '../src/fisica.js';
import {inp,prev} from '../src/input.js';
import {update} from '../src/partita.js';
import {giveBall,battiScadenza,tiroLiberoVietato} from '../src/regole.js';
import {ball,game,teams,setCtrl,ctrl,fight,allPlayers} from '../src/stato.js';
import {stat} from '../src/statistiche.js';
import {doShoot,launch,startAct} from '../src/tiri.js';

const dt=1/60;
const pos=p=>({x:p.x,y:p.y??0,z:p.z});
const distanza3D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const fischi=()=>eventi.filter(e=>e.tipo==='possesso'&&/azione scadut/i.test(e.testo));
const conteggi=()=>stat.squadre.map(s=>[s.tiri,s.gol,s.parate]);
const tempiScaduti=t=>Object.values(stat.squadre[t.idx].azioni).reduce((somma,a)=>somma+a.tempo,0);
const posiziona=(p,x,z)=>Object.assign(p,{x,z,vx:0,vz:0,fx:p.team.dir,fz:0,stunUntil:0,act:null,cut:null});
function comanda(v={}){Object.assign(prev,inp);Object.assign(inp,{x:0,z:0,pass:false,shoot:false,desktopPass:false,to:false},v);update(dt);}
function campione(t,p){return {t,palla:pos(ball),nuotatore:{...pos(p),n:p.num}};}

export function provaFinePossesso(prepara,numeroCasuale){
 const tracce=[];
 function scena(dir){
  // La squadra umana attacca in entrambi i versi: la partita cambia campo.
  const {att,dif,p,gk}=prepara(dir,1,0);
  Object.assign(game,{rimessaLaterale:null,menuTempi:null,cambiLiberi:false,time:150,possT:131,clock:110,shot:1.3});
  Object.assign(inp,{x:0,z:0,pass:false,shoot:false,desktopPass:false,to:false});Object.assign(prev,inp);
  for(const t of teams){
   Object.assign(t,{human:true,cambio:null,coda:[],contro:null,score:0,prossimoControllo:Infinity,timeouts:0});
   for(const q of t.players){
    posiziona(q,dir*(t===att?1.6:8.6),-8+q.i*1.35);
    Object.assign(q,{decideT:90,freeThrow:false,autobattuta:null,colpi:[],tackleCD:9,rientro:null,areaT:0});
   }
  }
  posiziona(att.players[0],-dir*11.7,0);posiziona(gk,dir*11.75,-.3);
  posiziona(dif.players[2],dir*7.7,3.8);posiziona(p,dir*4.4,4.1);
  giveBall(p);setCtrl(p);game.possT=131;game.shot=1.3;
  fight.active=false;
  p.ballW=[p.x+dir*.2,.68,p.z];updateBall(0);
  return {att,dif,p,gk,dir};
 }
 function scadenza(dir,tipo,lato=1){
  const s=scena(dir),{att,dif,p}=s,tempiPrima=tempiScaduti(att),primaSirena=[];
  const spostata=dir===1&&tipo==='appoggio';
  if(lato<0){
   for(const q of allPlayers)q.z=-q.z;
   p.ballW[2]=p.z;updateBall(0);
  }
  if(tipo==='angolo'){
   // Davvero il comando di gioco PASSA con la leva in campo verso l'angolo.
   const dx=dir*(HL-1.35)-p.x,dz=lato*(HW-1.6)-p.z,d=Math.hypot(dx,dz);
   comanda({x:dx/d,z:dz/d,pass:true});
   for(let f=0;f<40&&ball.state==='held';f++)comanda();
   assert.equal(ball.kind,'scaricoAngolo','lo scarico inizia col normale PASSA puntato in angolo');
   assert.equal(ball.target,null);assert.equal(ball.daTiro,false);assert.equal(ball.shooter,p);
  }else if(tipo==='volo'){
   launch(p,dir*7,.38,7.65,.78,'pass',0);ball.target=att.players[3];
   updateBall(dt);game.shot=dt/2;
  }else game.shot=dt/2;
  const origine=pos(ball);
  let prima,velocita,maxX=Math.abs(ball.x),maxZ=Math.abs(ball.z);
  function estensione(){maxX=Math.max(maxX,Math.abs(ball.x));maxZ=Math.max(maxZ,Math.abs(ball.z));}
  for(let f=0;f<180&&game.state==='play';f++){
   prima=pos(ball);velocita={x:ball.vx,z:ball.vz};primaSirena.push({t:-game.shot,palla:prima});comanda();estensione();
  }
  const r=game.rimessaLaterale;
  assert.equal(r?.tipo,'scadenza',tipo+' si ferma al termine del possesso');
  assert.equal(r.fase,'recupera');assert.ok(r.squadra===dif&&ball.holder===null);
  assert.equal(fischi().length,1);assert.equal(tempiScaduti(att),tempiPrima+1);
  const clock=game.clock,eff=game.time,shot=game.shot,zero=[[0,0,0],[0,0,0]];
  assert.equal(shot,0);assert.deepEqual(conteggi(),zero);
  if(tipo==='appoggio')assert.ok(dist(prima,ball)<.5&&ball.y<=BRV+.12,'appoggio in acqua vicino a chi lascia palla');
  else{
   assert.ok(distanza3D(prima,ball)<.5,'palla continua al fischio');
   if(tipo==='volo')assert.ok(velocita.x*ball.vx+velocita.z*ball.vz>2,'moto del passaggio conservato');
   if(tipo==='angolo')assert.ok(dist(origine,ball)>2,'scarico di più metri dalla mano');
  }
  const traccia={tipo,dir,lato,origine,clock,primaSirena,campioni:[campione(0,r.battitore)]};
  const inizio=pos(r.battitore);
  let frame=0,passoMax=0,presa,quotaMin=Infinity,quotaMax=-Infinity;
  for(;frame<1800&&r.fase==='recupera';){
   const b=pos(ball),q=allPlayers.map(pos),raccolta=r.raccolta;
   comanda(spostata?{x:-.75}:{});frame++;estensione();
   assert.equal(game.state,'stop');assert.equal(game.time,eff);assert.equal(game.clock,clock);assert.equal(game.shot,shot);
   for(const [i,atleta] of allPlayers.entries())assert.ok(dist(q[i],atleta)<.12,'recupero senza spostare i corpi istantaneamente');
   passoMax=Math.max(passoMax,distanza3D(b,ball));
   if(!raccolta&&r.raccolta){presa=pos(ball);traccia.primoContatto=frame*dt;assert.ok(dist(r.battitore,ball)<.56,'si raccoglie soltanto a portata di mano');}
   if(frame%12===0||r.fase==='pronta')traccia.campioni.push(campione(frame*dt,r.battitore));
  }
  assert.equal(r.fase,'pronta',tipo+' il recuperante raggiunge il pallone');
  assert.ok(presa&&frame>=10&&passoMax<.55&&dist(inizio,r.battitore)>.5,'raccolta effettiva con spostamento continuo');
  assert.ok(ball.holder===r.battitore&&ctrl===r.battitore&&r.battitore.team===dif);
  if(tipo==='angolo'){
   assert.ok(Math.abs(presa.x)>HL-3.5&&Math.abs(presa.z)>HW-3.5,'palla recuperata presso l’angolo');
   assert.ok(maxX<=HL-vasca.raggioUrti&&maxZ<=HW-vasca.raggioUrti,'scarico interamente entro le corde '+JSON.stringify([maxX,maxZ]));
  }
  traccia.maxX=maxX;traccia.maxZ=maxZ;
  traccia.presa=presa;traccia.tempoPresa=frame*dt;traccia.passoMassimo=passoMax;
  const battitore=r.battitore;
  for(let i=0;i<36;i++){comanda(spostata?{x:-.75,shoot:i<9}:{shoot:i<9});assert.equal(game.state,'stop');assert.equal(game.shot,shot);assert.equal(game.clock,clock);assert.equal(r.fase,'pronta');}
  assert.equal(battiScadenza(p),false);assert.equal(battiScadenza(battitore,p),false);
  if(tipo==='appoggio'){
   if(spostata)comanda();
   comanda({x:dif.dir*.8});
   assert.equal(r.fase,'autobattuta','il movimento comanda il palleggio sul posto');
  }else{
   if(tipo==='volo'&&dir===1){
    comanda({desktopPass:true});assert.equal(r.fase,'pronta','D premuto lascia ancora scegliere la mira');
    comanda();
   }else comanda({pass:true});
   assert.equal(r.fase,'passaggio','PASSA o rilascio di D comanda il gesto verso un compagno');
   assert.ok(r.destinatario!==battitore&&r.destinatario.team===dif);
  }
  for(let i=0;i<90&&game.state==='stop';i++){
   assert.equal(game.clock,clock);assert.equal(game.shot,shot);assert.equal(game.time,eff);
   if(tipo==='appoggio'){quotaMin=Math.min(quotaMin,ball.y);quotaMax=Math.max(quotaMax,ball.y);}
   comanda();
   if(game.state==='play')traccia.tempoGesto=(i+1)*dt;
  }
  assert.equal(game.state,'play');assert.equal(game.rimessaLaterale,null);
  assert.ok(game.possTeam===dif);assert.equal(game.shot,SHOT_CLOCK);assert.equal(game.clock,clock);assert.equal(game.time,eff);
  if(tipo==='appoggio'){
   assert.ok(ball.holder===battitore&&tiroLiberoVietato(battitore),'il battitore può nuotare ma deve passare prima del tiro');
   assert.ok(quotaMax-quotaMin>.045,'il palleggio si stacca dall’acqua');traccia.salto=quotaMax-quotaMin;
  }else assert.ok(ball.kind==='pass'&&ball.shooter===battitore&&ball.holder===null,'i 28 secondi ripartono al rilascio del passaggio');
  assert.equal(fischi().length,1);assert.equal(tempiScaduti(att),tempiPrima+1);assert.deepEqual(conteggi(),zero);
  assert.deepEqual(teams.map(t=>t.score),[0,0]);comanda();assert.ok(game.clock<clock&&game.time>eff&&game.shot<SHOT_CLOCK);
  tracce.push(traccia);
 }
 function raccoltaTraICorpi(dir){
  // Seme 1000, T3 0:28,97, fotogramma 37587 della partita senza comandi.
  // Fotogramma reale: ITA 9 è a 11 cm dal pallone e due coppie quasi
  // sovrapposte separano la palla ferma da HUN 6, a 69 cm.
  const {att,dif}=scena(dir);
  const punti=[[-11.80,0],[8.401,.515],[10.777,3.284],[10.691,-2.881],[7.838,2.964],[9.912,-5.183],[8.867,-.073],
   [11.80,-.286],[9.83,1.09],[11.697,-2.927],[11.766,3.343],[10.963,-5.417],[8.868,3.037],[9.525,.382]];
  for(const q of allPlayers){
   const [x,z]=punti[q.team.idx*7+q.i];posiziona(q,x*dir,z*dir);
  }
  const ostacolo=att.players[6],compagno=dif.players[1],b=dif.players[6];
  Object.assign(ostacolo,{vx:-.156*dir,vz:.232*dir,fx:.868*dir,fz:.497*dir});
  Object.assign(b,{vx:-.017*dir,vz:-.024*dir,fx:-.814*dir,fz:-.580*dir});
  setCtrl(ostacolo);dif.human=false;
  Object.assign(game,{period:3,time:523.883,clock:28.967,shot:0,possTeam:att});
  Object.assign(ball,{state:'free',holder:null,x:8.960*dir,y:.073,z:-.019*dir,vx:0,vy:0,vz:0});
  comanda();const r=game.rimessaLaterale,clock=game.clock;
  assert.ok(r?.battitore===b&&dist(b,ball)>.65&&dist(ostacolo,ball)<.12);
  const inizio=pos(ostacolo),inizioCompagno=pos(compagno);
  let passoMax=0;
  for(let i=0;i<240&&r.fase==='recupera';i++){
   const prima=allPlayers.map(pos);comanda();
   for(let j=0;j<prima.length;j++)passoMax=Math.max(passoMax,dist(prima[j],allPlayers[j]));
   assert.equal(game.clock,clock);assert.equal(game.shot,0);
  }
  assert.ok(r.fase==='pronta'&&ball.holder===b&&dist(ball,b)<=.48,'presa raggiunta senza spostare la palla');
  assert.ok(dist(inizio,ostacolo)>.18&&dist(inizioCompagno,compagno)>.1,'sia marcatore che compagno fanno spazio');
  assert.ok(passoMax<.065,'ciascuno apre il varco con il normale movimento in acqua');
  for(let i=0;i<90&&game.state==='stop';i++)comanda();
  assert.ok(game.state==='play'&&game.possTeam===dif&&game.shot===SHOT_CLOCK&&fischi().length===1);
 }
 function tiroInTempo(dir,finePeriodo){
  const {att,p,gk}=scena(dir);
  posiziona(p,dir*7.8,1.8);p.ballW=[p.x+dir*.15,.94,p.z];posiziona(gk,dir*11.5,-4);
  updateBall(0);game.shot=dt/2;if(finePeriodo)game.clock=dt/2;
  numeroCasuale(.54);doShoot(p,.94,false,.4);numeroCasuale(.999);
  assert.ok(ball.state==='flight'&&ball.daTiro);assert.equal(stat.squadre[att.idx].tiri,1);
  comanda();assert.ok(ball.state==='flight'&&game.state==='play','tiro in volo oltre il tempo');
  assert.equal(fischi().length,0);assert.ok(!eventi.some(e=>e.tipo==='fine'));
  for(let i=0;i<180&&!eventi.some(e=>['gol','ripresa','parata','legno'].includes(e.tipo));i++)comanda();
  assert.ok(eventi.some(e=>['gol','ripresa','parata','legno'].includes(e.tipo)),'il tiro ha un esito reale');
  assert.equal(stat.squadre[att.idx].tiri,1);assert.equal(fischi().length,0);
 }
 function intercetto(dir){
  const {att,dif,p}=scena(dir),q=dif.players[2];posiziona(q,dir*5.7,4.1);
  launch(p,dir*8,.44,4.1,.55,'pass',0);ball.target=att.players[3];game.shot=.45;
  numeroCasuale(.001);let tempo=0;
  while(tempo<.45&&ball.holder!==q){comanda();tempo+=dt;}
  numeroCasuale(.999);assert.ok(ball.holder===q&&game.possTeam===dif,'intercetto nella traiettoria prima della sirena');
  assert.equal(stat.squadre[dif.idx].intercetti,1);assert.ok(tempo<.45);
  for(let i=0;i<24;i++)comanda();
  assert.equal(fischi().length,0);assert.ok(game.shot>SHOT_CLOCK-1&&game.state==='play');
  assert.deepEqual(conteggi(),[[0,0,0],[0,0,0]]);
 }
 function gestoInRitardo(dir){
  const {p}=scena(dir);
  startAct(p,'shot',.30,()=>doShoot(p,.9,false,0));
  game.shot=.011;
  // A 15 fps il rilascio sarebbe nel fotogramma, ma 6 ms DOPO la sirena.
  p.act.t=p.act.wind+p.act.frusta-.017;
  update(1/15);
  assert.equal(fischi().length,1);assert.equal(game.rimessaLaterale?.tipo,'scadenza');
  assert.deepEqual(conteggi(),[[0,0,0],[0,0,0]]);
 }
 function scaricoUmano(dir,caso){
  const {p,att}=scena(dir),m=att.players[2];
  const dx=dir*(HL-1.35)-p.x,dz=HW-1.6-p.z,d=Math.hypot(dx,dz);
  // Lo stesso comando conserva un passaggio ordinario nelle tre situazioni.
  if(caso==='in mira')posiziona(m,p.x+.43*dx,p.z+.43*dz);
  if(caso==='tempo ampio')game.shot=6;
  if(caso==='fine quarto'){game.period=4;game.clock=.92;}
  comanda({x:dx/d,z:dz/d,pass:true});
  for(let i=0;i<30&&ball.state==='held';i++)comanda();
  assert.ok(ball.kind==='pass'&&ball.target?.team===att,caso+' conserva PASSA');
  if(caso==='in mira')assert.ok(ball.target===m,'il compagno sulla direttrice ha precedenza sull’acqua');
 }
 function sceltaComputer(dir,scelta){
  const {p,att,dif}=scena(dir);
  setCtrl(dif.players[2]);att.human=false;
  for(const t of teams)for(const m of t.players){
   if(m!==p&&!m.isGK)posiziona(m,-dir*(t===att?3:2),-7+m.i*.95);
  }
  if(scelta==='tiro')posiziona(p,dir*7.8,1.3);
  else{
   posiziona(p,-dir*2.7,3.8);
   if(scelta==='lascia'){
    posiziona(dif.players[1],dir*(HL-1.35),HW-1.6);
    posiziona(dif.players[2],dir*(HL-1.35),1.6-HW);
   }
  }
  updateBall(0);ball.holdTime=.50;p.ballW=[p.x,.70,p.z];game.shot=1.1;
  aiCarrier(p,dt);
  if(scelta==='lascia'){
   assert.ok(!p.act,'nessuno scarico senza spazio in angolo');
   while(game.state==='play'&&game.shot>0)comanda();
   assert.ok(game.rimessaLaterale?.portatore===p&&fischi().length===1,'la CPU lascia la palla sul posto');
  }else{
   assert.ok(p.act,'la CPU inizia la sua azione');
   for(let i=0;i<45&&ball.holder===p;i++)comanda();
   assert.equal(ball.kind,scelta==='tiro'?'shot':'scaricoAngolo',scelta+' CPU');
   assert.equal(stat.squadre[att.idx].tiri,scelta==='tiro'?1:0);
  }
 }
 function recuperoAlBordo(dir){
  const {p,dif}=scena(dir);
  posiziona(dif.players[2],dir*4.4,8.0);
  const x=p.x,z=dir*(vasca.vascaZ+.28);
  Object.assign(ball,{state:'free',holder:null,target:null,kind:null,x,z,y:BRV,daTiro:false,
    vx:0,vy:0,vz:0,afterShot:false,pickupCD:0});
  game.shot=0;comanda();
  const r=game.rimessaLaterale;
  assert.equal(r?.tipo,'scadenza');assert.ok(dist(ball,{x,z})<.01);
  const cronometro=game.clock;
  let rinvio=false;
  for(let i=0;i<1800&&r.fase==='recupera';i++){
   comanda();rinvio||=!!r.bordo?.rinvio;
   assert.equal(game.clock,cronometro);assert.equal(game.shot,0);
  }
  assert.ok(rinvio&&r.fase==='pronta'&&ball.holder===r.battitore,'la fascia irraggiungibile viene rinviata in acqua');
  assert.ok(Math.abs(ball.x)<HL&&Math.abs(ball.z)<HW);
 }
 function battutaCPU(dir,passabile){
  const {dif,att}=scena(dir);game.shot=dt/2;comanda();
  const r=game.rimessaLaterale;
  while(r.fase==='recupera'&&r.attesa<12)comanda();
  const b=r.battitore,c=dif.players.find(q=>q!==b&&!q.isGK);
  assert.equal(r.fase,'pronta');dif.human=false;
  for(const q of dif.players)if(q!==b)posiziona(q,-dir*7,-7);
  for(const q of att.players)if(!q.isGK)posiziona(q,-dir*5,-7);
  posiziona(c,b.x-dif.dir*2.5,b.z-.3);
  if(!passabile)posiziona(att.players[1],c.x,c.z);
  for(let i=0;i<18;i++){comanda();assert.equal(r.fase,'pronta','la CPU prende tempo per leggere la situazione');}
  for(let i=0;i<8&&r.fase==='pronta';i++)comanda();
  assert.equal(r.fase,passabile?'passaggio':'autobattuta','scelta alla presa CPU');
  if(passabile)assert.ok(r.destinatario===c);
 }
 // Il caso "senza comandi" usa davvero una squadra umana inattiva. La distanza
 // impone una nuotata più lunga della finestra assistita prima ancora della presa.
 function battutaAssistita(caso,dir){
  const {att,dif}=scena(dir);
  for(const q of dif.players)posiziona(q,dir*(q.isGK?11.8:9.7),-5.8+q.i*.38);
  game.shot=dt/2;comanda();
  const r=game.rimessaLaterale,clock=game.clock,eff=game.time;
  function verificaStop(){
   assert.equal(game.state,'stop');assert.equal(game.clock,clock);assert.equal(game.time,eff);
   assert.equal(game.shot,0);assert.ok(game.possTeam===att);
  }
  while(r.fase==='recupera'&&r.attesa<25){
   assert.equal(ball.holder,null);comanda();verificaStop();
  }
  assert.ok(r.fase==='pronta'&&r.prontaDa>3.1&&ball.holder===r.battitore,'la nuotata non consuma la finestra assistita');
  const conD=caso==='D trattenuto'||caso==='rilascio D';
  const tempoComando=caso==='levetta'?2.70:conD?4:3;
  while(r.attesa+dt-r.prontaDa<tempoComando){
   comanda(conD?{desktopPass:true}:{});
   verificaStop();assert.equal(r.fase,'pronta','nessuna battuta anticipata: '+caso);
  }
  const input={pass:caso==='PASSA',desktopPass:caso==='D trattenuto',x:caso==='levetta'?.80:0};
  comanda(input);verificaStop();
  const passa=caso==='PASSA'||caso==='rilascio D',inizioGesto=r.attesa;
  assert.equal(r.fase,passa?'passaggio':'autobattuta','priorità al comando manuale: '+caso);
  assert.ok(r.attesa-r.prontaDa>=tempoComando&&r.attesa-r.prontaDa<tempoComando+dt);
  let alto=ball.y,basso=ball.y;
  for(let i=0;i<60&&game.state==='stop';i++){
   verificaStop();comanda();
   alto=Math.max(alto,ball.y);basso=Math.min(basso,ball.y);
  }
  assert.equal(game.state,'play');assert.equal(game.clock,clock);assert.equal(game.time,eff);
  assert.equal(game.shot,SHOT_CLOCK);assert.ok(game.possTeam===dif);assert.equal(fischi().length,1);
  if(passa)assert.ok(ball.holder===null&&ball.kind==='pass'&&ball.shooter===r.battitore);
  else{
   assert.ok(ball.holder===r.battitore&&tiroLiberoVietato(r.battitore));
   assert.ok(alto-basso>.10&&r.attesa-inizioGesto>=.28&&r.attesa-inizioGesto<.28+dt,'si riparte solo al ritorno del palleggio reale');
  }
  comanda();assert.ok(game.clock<clock&&game.time>eff&&game.shot<SHOT_CLOCK);
  assert.deepEqual(conteggi(),[[0,0,0],[0,0,0]]);
 }
 for(const dir of [-1,1]){
  for(const tipo of ['appoggio','volo','angolo'])scadenza(dir,tipo);
  scadenza(dir,'angolo',-1);
  tiroInTempo(dir,false);tiroInTempo(dir,true);intercetto(dir);gestoInRitardo(dir);
  for(const caso of ['in mira','tempo ampio','fine quarto'])scaricoUmano(dir,caso);
  for(const scelta of ['tiro','angolo','lascia'])sceltaComputer(dir,scelta);
  battutaCPU(dir,true);battutaCPU(dir,false);recuperoAlBordo(dir);raccoltaTraICorpi(dir);
  const {att}=scena(dir);att.timeouts=2;game.shot=dt/2;comanda({to:true});
  assert.equal(att.timeouts,2);assert.equal(stat.squadre[att.idx].timeout,0);
  assert.equal(fischi().length,1);assert.equal(game.rimessaLaterale?.tipo,'scadenza');
  scena(dir);game.clock=game.shot=dt/2;comanda({to:true});
  assert.equal(game.clock,0);assert.equal(fischi().length,0);assert.ok(eventi.some(e=>e.tipo==='fine'));
  assert.ok(!game.rimessaLaterale,'alla fine del periodo nessuna battuta dei 28 secondi');
 }
 for(const [i,caso] of ['inattivo','PASSA','levetta','D trattenuto','rilascio D'].entries())battutaAssistita(caso,i%2?1:-1);
 const file=process.argv.find(a=>a.startsWith('--traccia-fine-possesso='))?.split('=')[1];
 if(file)writeFileSync(file,JSON.stringify(tracce,null,2));
 console.log('PASS fine possesso, 45 scene a due versi:',tracce.map(t=>t.tipo+' '+t.dir+'/'+t.lato+' pronto '+t.tempoPresa.toFixed(2)+' s, gesto '+t.tempoGesto.toFixed(2)+' s').join(' | '));
}
