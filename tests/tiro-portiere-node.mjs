// Un tiro vero verso il portiere vero (v1.63), con i moduli del gioco e senza browser: serve alla prova portiere-riflessi e alla misura
// strumenti/sonda-parate.mjs. Il portiere parte fermo al suo posto, senza finte, muro o cambi di lato: è il caso migliore per lui.
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=11;window.__rnd=()=>{seme=seme+0x6D2B79F5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const dt=1.1/60;
const {ball:B,game:G,teams,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {gkTarget}=await import('../src/ia.js');
const {updateBall}=await import('../src/fisica.js');
const {velocitaDiLancio}=await import('../src/palla.js');
const {muoviPortiere}=await import('../src/portiere-movimento.js');
applicaSquadre('ITA','HUN');
const [att,dif]=teams,gk=dif.players[0],p=att.players[4],dir=1;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
// dist: metri dalla porta; lato: 0 davanti, 1 a 32 gradi; v: m/s; [pz,py]: punto della porta; verso: palo (1 o -1).
// contro (v1.77): m/s con cui il portiere si sta spostando dall'altra parte quando parte il tiro (spiazzato).
export function tiro(rif,dist,lato,v,forza,[pz,py],verso,{contro=0}={}){
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:20,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,autoplay:true,fermoFallo:null,scattando:false});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null});
    for(const q of t.players)Object.assign(q,{x:-8*dir,z:t===att?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:.8,excluded:false,uscendo:false,stunUntil:0,charging:false,act:null,freeThrow:false,
      fakedUntil:0,fintaLato:null,abboccaT:-9,tentativoPortiere:null,portiereManuale:false,uscitaPortiere:null,letturaPallaPortiere:null});}
  gk.s={...gk.s,rif,pos:78,usc:75,res:78};
  Object.assign(B,{state:'held',daTiro:false,tentativoPortiere:null,kind:null,toccoPortiere:false,inRete:false,parataDaRegistrare:null,parataRegistrata:false,rimbalzo:false});
  const a=lato*.55;Object.assign(p,{x:gx-dir*dist*Math.cos(a),z:dist*Math.sin(a)});giveBall(p);Object.assign(B,{x:p.x,z:p.z,y:.3});
  Object.assign(dif.players[4],{x:gx-dir*2,z:-6});
  const posto=gkTarget(gk);Object.assign(gk,{x:gx-dir*Math.min(1.15,Math.abs(gx-posto.x)),z:posto.z,fx:-dir,fz:0});
  const da=[p.x+.4*dir,1.05,p.z],tz=pz*verso,T=Math.hypot(gx-da[0],tz-da[2])/v,L=velocitaDiLancio(...da,gx,py,tz,T,20),gol=att.score,
    versoPalla=Math.sign(da[2]+(tz-da[2])*(gk.x-da[0])/(gx-da[0])-gk.z);      // da che parte del portiere passa la palla
  Object.assign(B,{state:'flight',kind:'shot',daTiro:true,holder:null,x:da[0],y:da[1],z:da[2],vx:L.vx,vy:L.vy,vz:L.vz,wx:L.wx,wy:L.wy,wz:L.wz,flightT:0,shooter:p,lastTeam:att,target:null,
    shotPower:forza,lob:false,crossZ:tz,rigore:false,tipoTiro:'perimetro',gkZ0:gk.z,gkVz0:-versoPalla*contro,gkFuoriPosto:0,sorpresa:0,firma:false,distTiro:dist,angoloTiro:Math.cos(a),marcato:.3,liberato:false,
    dopoCambio:false,daFermo:false,saveChecked:false,afterShot:false,skipped:false,deviataInPorta:false,ignora:null,revisioneTiro:(B.revisioneTiro||0)+1,pickupCD:.2,costoTentativoPortiere:false});
  B.intercept?.clear?.();
  let toccata=false,fermo=null;const z0=gk.z;gk.vz=-versoPalla*contro;let contrario=0,mano=0;
  for(let i=0;i<70&&G.state==='play'&&B.state==='flight';i++){
    G.time+=dt;const tg=gkTarget(gk);muoviPortiere(gk,tg,dt);updateBall(dt);
    if(fermo===null&&Math.abs(gk.z-z0)>.03)fermo=B.flightT;
    contrario=Math.min(contrario,(gk.z-z0)*versoPalla);const S=gk.tentativoPortiere?.sfere;if(S)mano=Math.max((S[24].centro[2]-z0)*versoPalla,(S[25].centro[2]-z0)*versoPalla);
    toccata||=!!B.toccoPortiere;if(B.vx*dir<0)break;
  }
  const entrata=att.score>gol||B.inRete;
  return {parata:toccata&&!entrata||B.holder===gk,toccata,parte:fermo,contrario,mano,corpo:(gk.z-z0)*versoPalla};
}
