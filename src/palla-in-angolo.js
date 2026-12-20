// Scarico tattico negli ultimi secondi: la destinazione è acqua libera.
import { Vector3 } from 'three';
import { ALZATA, HW, clamp, dist } from './costanti.js';
import { direzioneSulloSchermo } from './grafica/direzione-camera.js';
import { ball, game, goalX, other } from './stato.js';
import { CARICHE } from './taratura.js';
import { laneClear, launch, startAct } from './tiri.js';

const origine=new Vector3(), arrivo=new Vector3(), stick={x:0,z:0};
function puoScaricare(p){
  return game.state==='play'&&game.possTeam===p.team&&ball.holder===p&&!p.freeThrow&&!game.penalty&&
    game.shot<=2&&game.shot>CARICHE.passaggio+.09+.4*ALZATA*(p.oriz||0)&&game.clock>game.shot;
}
function angoli(p){
  const x=goalX(p.team)-p.team.dir*1.35;
  return [{x,z:HW-1.6},{x,z:1.6-HW}];
}
export function angoloPerMira(p,ix,iz,camera=null){
  const forza=Math.hypot(ix,iz);
  if(forza<.55||!puoScaricare(p))return null;
  let sx=ix/forza,sz=iz/forza;
  if(camera){
    direzioneSulloSchermo(camera,sx,sz,stick);sx=stick.x;sz=stick.z;
    origine.set(p.x,.2,p.z).project(camera);
  }
  function allineamento(q){
    let x=q.x-p.x,z=q.z-p.z;
    if(camera){
      arrivo.set(q.x,.2,q.z).project(camera);
      x=(arrivo.x-origine.x)*camera.aspect;z=origine.y-arrivo.y;
    }
    return (x*sx+z*sz)/(Math.hypot(x,z)||1);
  }
  // Sulla stessa direttrice la priorità resta al compagno che si può servire.
  const punto=angoli(p).sort((a,b)=>allineamento(b)-allineamento(a))[0];
  const d=dist(p,punto);
  if(d<2||allineamento(punto)<.978||p.team.players.some(m=>m!==p&&!m.excluded&&!m.uscendo&&
    dist(p,m)<=d+1&&allineamento(m)>.974))return null;
  return punto;
}
export function angoloPerRientro(p){
  if(!puoScaricare(p))return null;
  const avversari=other(p.team).players.filter(m=>!m.excluded&&!m.uscendo);
  if(!avversari.length)return null;
  const distanzaRecupero=q=>Math.min(...avversari.map(m=>dist(m,q)));
  let vantaggio=distanzaRecupero(p)+1.8,punto=null;
  for(const q of angoli(p)){
    const separazione=distanzaRecupero(q);
    if(separazione>vantaggio&&dist(p,q)>=3&&laneClear(p,q.x,q.z,p.team,.65)){
      vantaggio=separazione;punto=q;
    }
  }
  return punto;
}
export function avviaPallaInAngolo(p,q){
  if(!q||!puoScaricare(p)||p.act&&!p.act.done)return false;
  const possesso=game.possT;
  startAct(p,'pass',CARICHE.passaggio,()=>{
    if(game.state!=='play'||ball.holder!==p||game.possT!==possesso||game.shot<=0)return;
    // q è il punto di raccolta. La sfera deve toccare l’acqua prima:
    // anche un lancio morbido scivola ancora lungo la sua direzione di arrivo.
    const x=p.ballW?.[0]??p.x,z=p.ballW?.[2]??p.z;
    const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz)||1;
    const tratto=1-Math.min(.32,2.7/d);
    const t=clamp(d/8.4,.48,2.65);
    launch(p,x+dx*tratto,-.15,z+dz*tratto,t,'scaricoAngolo',1.5);
    Object.assign(ball,{target:null,tx:q.x,tz:q.z,anticipoBattuto:null,rigore:false,afterShot:false,cambioLato:false});
  },[q.x,q.z]);
  return true;
}
