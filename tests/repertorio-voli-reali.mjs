// I tiri guidati passano da doShoot o dal comando di prima intenzione. Il
// tempo disponibile viene dal motore a 60 Hz, inclusi portiere, muro e legni.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { avviaMotoreNode } from './motore-node.mjs';

const periferiche=fileURLToPath(new URL('../strumenti/confronto-telecronaca/periferiche.mjs',import.meta.url));
avviaMotoreNode({'cronaca.js':periferiche,'menu.js':periferiche});
globalThis.window=globalThis;
let seme=920;
window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball,game,teams,goalX}=await import('../src/stato.js');
const {HL,HW}=await import('../src/costanti.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {giveBall}=await import('../src/regole.js');
const {doShoot,avviaTiroAlVolo,startAct}=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {ascoltatori}=await import('../src/cronaca.js');
const {stat,azzeraStatistiche}=await import('../src/statistiche.js');
const replay=await import('../src/replay.js');
const {snapshotMatch}=await import('../src/telecronaca/contesto.js');
const {createCommentaryAdapter}=await import('../src/telecronaca/adapter.js');
const {isGoalEvent,isShotRelease,isShotOutcome,staleReason,DEFAULT_CONFIG}=await import('../src/telecronaca/regia.js');
const riscontri=[];
const posizioni=[[1.35,0],[2.5,1.8],[5.3,-4.1],[7.2,0],[8.1,5.6],[11.3,-6.8]];
for(const [d,z] of posizioni) for(const [gesto,potenza] of [
  ['polso',.3],['forte',.9],['palombella',.48],['prima intenzione',.72],
  ...(d<3?[['beduina',.72],['sciarpa',.7],['rovesciata',.8]]:[]),
]) for(const inPiu of [false,true]) {
  applicaSquadre('ITA','HUN');azzeraStatistiche();replay.azzeraReplay();
  const [att,dif]=teams;att.dir=1;dif.dir=-1;
  for(const t of teams){
    t.human=false;t.score=0;t.contro=null;
    for(const [i,p] of t.players.entries())Object.assign(p,{x:t===att?-4+i:5+i,z:(i%2?1:-1)*8,
      fx:t.dir,fz:0,vx:0,vz:0,excluded:false,act:null,charging:false,freeThrow:false,stunUntil:0,
      uscendo:false,stamina:1,pressatoUntil:0,allontanaFallo:null});
  }
  const diSpalle=['beduina','sciarpa','rovesciata'].includes(gesto);
  const p=att.players.find(q=>diSpalle?q.scheda.ruolo===1:q.scheda.ruolo>1 && (!inPiu || q.mano==='S'))
    || att.players.find(q=>q.scheda.ruolo>1);
  const gk=dif.players[0],gx=goalX(att);
  Object.assign(p,{x:gx-d,z,fx:diSpalle?-1:1,fz:0});
  Object.assign(gk,{x:gx-.65,z:z*.1,fx:-1,fz:0});
  Object.assign(dif.players.at(-1),{excluded:inPiu,exclT:18,exclArrivato:inPiu});
  Object.assign(game,{state:'play',period:1,clock:110,shot:20,time:30,possT:30,possTeam:att,
    autoplay:true,after:null,penalty:null,rigoriFinali:null,arcade:null,fermoFallo:null,scattando:false});
  Object.assign(ball,{state:'held',holder:p,daTiro:false,kind:null,inRete:false,toccoPortiere:false,toccoDifesa:null});
  giveBall(p,true);Object.assign(ball,{x:p.x,z:p.z,y:.35});
  let ora=0,tiro,limiteVolo,esitoConfermato=false,limiteCoda;
  const stato=()=>snapshotMatch({game,ball,teams,stat,periodLength:180,halfLength:HL,halfWidth:HW,
    replay:replay.osservaReplay(),generation:replay.generazioneReplay});
  const osservatore=createCommentaryAdapter({now:()=>ora,readState:stato,
    subscribeAnnouncements:f=>{ascoltatori.push(f);return()=>ascoltatori.splice(ascoltatori.indexOf(f),1);},
    onDebug:e=>{if(e.reason==='adapter-error')throw Error(e.message);},
    onEvent:e=>{
      if(!tiro && isShotRelease(e)){tiro=e;return;}
      if(!tiro)return;
      if(limiteVolo==null && (isGoalEvent(e)||isShotOutcome(e)||isShotRelease(e)||e.type==='throw_in'))limiteVolo=ora;
      if(ora-limiteVolo<=18 && e.chainId===tiro.chainId && (isGoalEvent(e)||isShotOutcome(e)))esitoConfermato=true;
      else if(esitoConfermato && e.type!=='substitution_completed' && limiteCoda==null)limiteCoda=ora;
    }});
  try {
    if(gesto==='prima intenzione')assert.ok(avviaTiroAlVolo(p,potenza,.65));
    else {
      const tipo=diSpalle?gesto:gesto==='polso'?'polso':'shot';
      startAct(p,tipo,.14,()=>doShoot(p,potenza,gesto==='palombella',.65,diSpalle?{speciale:gesto}:gesto==='polso'?{polso:true}:{}));
    }
    for(let i=1;i<=180;i++){
      ora=Math.round(i*1000/60);replay.avanzaTempoReplay(1/60);
      if(!replay.trattieniMondoReplay())update(1/60);
      osservatore.poll();
      if(!tiro)continue;
      const attuale=stato();
      if(limiteVolo==null && staleReason(tiro,attuale,ora,DEFAULT_CONFIG,{continuing:true}))limiteVolo=ora;
      const ragione=staleReason(tiro,attuale,ora,DEFAULT_CONFIG,{playing:true});
      if(limiteVolo!=null && limiteCoda==null && (attuale.phase==='replay' || ragione && !['stale-score','stale-possession'].includes(ragione)))limiteCoda=ora;
      if(limiteVolo!=null && ora-tiro.time>1600)break;
    }
    assert.ok(tiro && Number.isFinite(limiteVolo) && limiteVolo>=tiro.time,gesto+' a '+d+' m');
    if(gesto==='polso')assert.ok(tiro.facts.includes('shot.gesture.polso'));
    if(gesto==='prima intenzione')assert.ok(tiro.facts.includes('shot.firstTimeAtRelease'));
    else assert.ok(!tiro.facts.includes('shot.firstTimeAtRelease'));
    const {teams:_team,stats:_stats,...contesto}=tiro.context;
    riscontri.push({evento:{...tiro,context:contesto},finestra:limiteVolo-tiro.time,
      limite:esitoConfermato?(limiteCoda??ora)-tiro.time:0});
  }finally{osservatore.dispose();}
}
assert.ok(riscontri.some(r=>r.evento.facts.includes('shot.gesture.tapin')));
assert.ok(riscontri.some(r=>r.evento.facts.includes('shot.attackingNumericalAdvantage')));
process.stdout.write(JSON.stringify(riscontri));
