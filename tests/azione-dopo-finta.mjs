// Dal caricamento deciso dalla CPU al lancio. La difesa occupa le corsie indicate
// da ciascuna scena; le azioni, il tempo del gesto e il volo sono quelli del gioco.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode();
globalThis.window=globalThis;
let estrazione=.05;
window.__rnd=()=>estrazione;
const {game,ball,teams,allPlayers,setCtrl,fight}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {centroAttacco,difensoreEntrata,resetDisposizioneTattica}=await import('../src/entrate.js');
const {giveBall}=await import('../src/regole.js');
const {azzeraStatistiche,apriAzione}=await import('../src/statistiche.js');
const {aiShoot,attackTarget}=await import('../src/ia.js');
const {movePlayer}=await import('../src/fisica.js');
const {updateActs}=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {offertaInFinta}=await import('../src/centroboa.js');

function scena(dir){
  applicaSquadre('ITA','HUN');
  const [t,d]=teams;
  t.dir=dir;d.dir=-dir;
  azzeraStatistiche();setCtrl(null);fight.active=false;
  Object.assign(game,{state:'play',time:100,period:1,clock:80,shot:16,autoplay:true,possTeam:t,possT:92,passaggi:4,penalty:null});
  for(const s of teams){
    applicaSchema(s,copiaSchema('arco'));resetDisposizioneTattica(s);
    Object.assign(s,{human:false,contro:null,cambio:null,accoppiamenti:null,entrataDopo:Infinity});
  }
  function metti(p,x,z){
    Object.assign(p,{x:x*dir,z:z*dir,vx:0,vz:0,fx:p.team.dir,fz:0});
  }
  for(const p of allPlayers){
    Object.assign(p,{act:null,excluded:false,uscendo:false,cut:null,freeThrow:false,stunUntil:0,pressatoUntil:0,biteUntil:0,
      fakedUntil:0,fintaLato:null,stamina:1,oriz:0,saltoFinta:-9,qte:null,fintaPronto:0});
    metti(p,-3+(p.team===t?0:1),-8+2.5*p.i);
  }
  const h=t.players[4],boa=centroAttacco(t),marcatore=difensoreEntrata(boa),muro=difensoreEntrata(h),gk=d.players[0];
  metti(h,6,2.6);metti(boa,9.5,0);metti(marcatore,10.45,-.12);metti(muro,7.55,2.15);metti(gk,11.8,0);
  h.scheda={...h.scheda,finta:'larga'};giveBall(h);apriAzione(t);
  Object.assign(ball,{x:h.x,y:.6,z:h.z,kind:null,holdTime:.6});
  return {h,boa,marcatore,muro,gk,metti};
}

function gioca(dir,caso){
  estrazione=.05;
  const {h,boa,marcatore,muro,gk,metti}=scena(dir);
  if(caso==='palo libero'){metti(muro,5.3,4.4);metti(gk,11.8,-.72);}
  if(caso==='scarico'){
    metti(marcatore,8.9,.45);metti(teams[1].players[1],7.65,1.52);
    metti(h.team.players[6],4.7,-2.4);
  }
  if(caso==='superiorità')teams[1].players[1].excluded=true;
  h.motivoTiro='pazienza';
  aiShoot(h,.70,false);
  assert.equal(h.act?.kind,'fake','la CPU inizia la finta');
  const partenza={x:boa.x,z:boa.z};
  let finta=false,preparato=false,reagito=false;
  const revisione=ball.revisioneTiro;
  for(let i=0;i<240;i++){
    game.time+=1/60;game.shot-=1/60;
    const target=attackTarget(boa);
    const dx=target.x-boa.x,dz=target.z-boa.z,n=Math.hypot(dx,dz);
    movePlayer(boa,dx/Math.max(1,n),dz/Math.max(1,n),!!target.sprint,1/60);
    // Fissa la risposta al primo accenno per confrontare i due esiti: nel
    // secondo caso il portiere abbocca davanti a una linea di tiro libera.
    estrazione=caso==='palo libero'?.02:.94;
    updateActs(1/60);
    if(h.fakeCount>0){
      finta=true;
      if(caso==='controllo umano'){game.autoplay=false;h.team.human=true;setCtrl(h);}
    }
    if(gk.fakedUntil>game.time)reagito=true;
    if(h.act?.kind==='pass'&&!h.act.done&&!preparato){
      preparato=true;
      if(caso==='linea richiusa')metti(marcatore,(boa.x+h.x)*dir/2,(boa.z+h.z)*dir/2);
      if(caso==='palla persa')giveBall(muro);
    }
    if(ball.state==='flight'||preparato&&!h.act||caso==='controllo umano'&&!h.act)break;
  }
  assert.ok(finta,'la finta deve arrivare al culmine');
  const lancio=ball.state==='flight'?ball.kind:null;
  const spostamento=Math.abs(boa.z-partenza.z);
  switch(caso){
    case 'servizio':
      assert.ok(spostamento>.35,'la boa scivola sulla spalla raggiungibile');
      assert.ok(preparato&&lancio==='pass'&&ball.target===boa,'il portatore serve la boa');
      break;
    case 'palo libero':
      assert.ok(reagito&&lancio==='shot'&&ball.shooter===h,'il portatore sfrutta il portiere fuori tempo');
      break;
    case 'scarico':
      assert.ok(preparato&&lancio==='pass'&&ball.target!==boa,'con centro e tiri chiusi cerca un appoggio');
      break;
    case 'linea richiusa':
      assert.ok(preparato&&ball.holder===h&&ball.revisioneTiro===revisione,'rilegge la linea prima di lanciare');
      break;
    case 'palla persa':
      assert.ok(preparato&&ball.holder===muro&&ball.revisioneTiro===revisione,'il vecchio passaggio decade al recupero');
      break;
    case 'controllo umano':
      assert.ok(!preparato&&ball.holder===h&&ball.revisioneTiro===revisione,'chi prende il controllo mantiene la scelta');
      break;
    case 'superiorità':
      assert.ok(!preparato&&lancio==='shot','in superiorità conserva il seguito previsto per il tiro');
      break;
  }
  return {porta:dir,caso,metriLaterali:+spostamento.toFixed(2),lancio};
}
// Tutti e 14 nuotano e decidono nella partita vera. Si prepara solo un possesso
// schierato, con il centro di spalle, dopo due passaggi; il gesto iniziale è libero.
function possessoCPU(){
  let seme=140;
  function casuale(){
    seme=(seme+0x6d2b79f5)|0;
    let r=Math.imul(seme^(seme>>>15),1|seme);
    r=(r+Math.imul(r^(r>>>7),61|r))^r;
    return ((r^(r>>>14))>>>0)/4294967296;
  }
  window.__rnd=casuale;
  applicaSquadre('ITA','CRO');
  const [t,d]=teams;
  azzeraStatistiche();fight.active=false;setCtrl(null);
  Object.assign(game,{state:'play',autoplay:true,time:120,clock:102,period:2,shot:23.7,possTeam:t,possT:115.7,passaggi:2});
  for(const s of teams){
    applicaSchema(s,copiaSchema('arco'));
    Object.assign(s,{human:false,dir:s===t?1:-1,defPlay:2,atkPlay:0,timeouts:0,nextDrive:125,entrataDopo:125,prossimoControllo:125});
  }
  const attacco=[[-11.8,0],[9.5,0],[10.3,5.6],[10.3,-5.6],[6,2.5],[6.2,-4.2],[4.4,0]];
  // v2.06: chi marca il portatore parte a 2,4 m da lui (prima 1,8). Il computer non finta più con un avversario a meno di 1,5 m (FINTA_MOTIVO): prima
  // questa finta cominciava con lui a 1,26 m, adesso a 1,8
  const difesa=[[11.85,0],[5.3,-.25],[10.45,-4.55],[10.5,4.6],[7.3,-3.6],[8.1,3.6],[10.45,-.12]];
  for(const p of allPlayers){
    const [x,z]=(p.team===t?attacco:difesa)[p.i];
    Object.assign(p,{x,z,fx:p.team.dir,fz:0,vx:0,vz:0,dx:0,dz:0,act:null,excluded:false,uscendo:false,
      stamina:1,decideT:.25,reazioneT:0,oriz:0,orizPrec:0,stunUntil:0,cut:null});
  }
  const h=t.players[4],boa=centroAttacco(t),l=Math.hypot(12.5-h.x,h.z);
  boa.fx=-1;h.fx=(12.5-h.x)/l;h.fz=-h.z/l;
  apriAzione(t);giveBall(h);setCtrl(null);
  Object.assign(ball,{x:h.x,z:h.z,holdTime:.70,kind:null});
  h.decideT=0;h.ricevutoT=game.time-.7;
  Object.assign(game,{possT:115.7,shot:23.7,passaggi:2});
  let finta=false,servizio=false,presa=false,tiro=false,rev=ball.revisioneTiro;
  seme=140;
  for(let i=0;i<190&&game.state==='play'&&game.possTeam===t&&!tiro;i++){
    update(1/60);
    if(h.act?.kind==='fake')finta=true;
    if(ball.revisioneTiro!==rev){
      rev=ball.revisioneTiro;
      if(!servizio){
        assert.ok(finta&&ball.kind==='pass'&&ball.shooter===h&&ball.target===boa,'il primo lancio dopo la finta è diretto alla boa');
        servizio=true;
      }else{
        assert.ok(presa&&ball.kind==='shot'&&ball.shooter===boa,'la boa conclude sullo stesso possesso');
        tiro=true;
      }
    }
    if(servizio&&ball.holder===boa)presa=true;
  }
  window.__rnd=()=>estrazione;
  assert.ok(finta&&servizio&&presa&&tiro,'la CPU sceglie la finta e il servizio alla boa, che riceve e tira');
}

function spallaCheSiApre(){
  const {h,boa,metti}=scena(1);
  const a=h.team.players[2],b=h.team.players[3];
  metti(a,boa.x,boa.z-.55);metti(b,boa.x,boa.z+.55);
  h.motivoTiro='pazienza';aiShoot(h,.70,false);
  assert.equal(h.act?.kind,'fake');
  assert.equal(offertaInFinta(boa,h),null,'i due compagni chiudono entrambi i percorsi laterali');
  game.time+=.14;metti(a,5,-4);
  const punto=offertaInFinta(boa,h);
  assert.ok(punto&&punto.z<boa.z,'la spalla diventata libera viene letta durante lo stesso gesto');
  metti(b,5,4);game.time+=.14;
  assert.equal(offertaInFinta(boa,h),punto,'il movimento resta sulla spalla già scelta');
}

possessoCPU();spallaCheSiApre();
const casi=['servizio','palo libero','scarico','linea richiusa','palla persa','controllo umano','superiorità'];
for(const dir of [1,-1])for(const caso of casi)console.log(gioca(dir,caso));
console.log('PASS azione dopo finta, '+(2*casi.length+2)+' situazioni.');
