// GIRATA DI SCHIENA DA FUORI (v2.25). Ale: «la girata di schiena del primo video, è un tiro speciale che dobbiamo capire come inserire». Con l'uomo
// attaccato alla schiena, chi ha estro porta la palla di lato a braccio teso, gira tutto il corpo dalla parte di quel braccio e la palla parte mentre
// il petto è ancora di fianco alla porta: passa di lato a chi marca. TIRO diventa oro quando si può (hud.js; con tastiera e controller la pillola in basso): un tocco la fa partire, tenuto
// resta il tiro di sempre; con il controller RB tenuto e X, come il tiro di precisione di FIFA. Numeri: GIRATA_TIRO in taratura.js.
// Qui: quando si può, il corpo che gira (fisica.js), da dove parte la palla (tiri.js). Il disegno è in grafica/schiena-vista.js.
import { ESTRO, GIRATA_TIRO as G } from './taratura.js';
import { ball, game, goalX, other } from './stato.js';
import { estro } from './estro.js';
import { rnd } from './costanti.js';
import { doShoot, startAct } from './tiri.js';
import { miraComandoZ } from './tiro-comando.js';
const DUE_PI=2*Math.PI, giro=a=>((a%DUE_PI)+DUE_PI)%DUE_PI;
export const saGirare=p=>!!p&&!p.isGK&&estro(p.scheda)>=ESTRO.girata;
// Il corpo gira dalla parte del braccio che tira: per un destro la spalla destra va indietro. Il verso è quello degli angoli del campo (x, z).
export const versoGirata=p=>p.mano==='S'?-1:1;
// quanto manca alla porta girando da quella parte (rad, 0-2π)
const mancaAllaPorta=(p,x,z)=>giro(versoGirata(p)*(Math.atan2(z-p.z,x-p.x)-Math.atan2(p.fz,p.fx)));
export function girataPossibile(p){
  if(!p||ball.holder!==p||game.state!=='play'||game.penalty||!saGirare(p)||p.excluded||p.uscendo||p.freeThrow||p.pressatoUntil>game.time||
    (p.stamina??1)<G.fiato||p.act&&!p.act.done||p.girata) return false;
  const gx=goalX(p.team), dx=gx-p.x, dz=-p.z, d=Math.hypot(dx,dz);
  if(d<G.da||d>G.a||(p.fx*dx+p.fz*dz)/d>G.spalle) return false;
  const m=mancaAllaPorta(p,gx,0); if(m<G.giro[0]||m>G.giro[1]) return false;
  // l'uomo sulla schiena, fra lui e la porta; dalla parte del braccio nessun altro
  const v=versoGirata(p), lx=-p.fz*v, lz=p.fx*v; let addosso=false;
  for(const q of other(p.team).players){
    if(q.isGK||q.excluded||q.uscendo) continue;
    const x=q.x-p.x, z=q.z-p.z, l=Math.hypot(x,z)||1; if(l>G.addosso) continue;
    if((x*dx+z*dz)/(l*d)<G.dietro) return false;      // uno davanti o di fianco gli toglie la palla mentre gira
    if((x*lx+z*lz)/l>0.75) return false;      // è già dalla parte da cui esce la palla
    addosso=true;
  }
  return addosso;
}
export function tiraGirata(p,aimZ=null){
  const z=miraComandoZ(aimZ);
  if(startAct(p,'girataTiro',G.carica,()=>doShoot(p,G.potenza,false,aimZ,{girata:true}),[goalX(p.team),0],z)===false) return false;
  const a=p.act; a.recupero=G.recupero;
  a.giroTiro={ da:Math.atan2(p.fz,p.fx), verso:versoGirata(p), tutto:mancaAllaPorta(p,goalX(p.team),0) };
  p.stamina=Math.max(0,p.stamina-G.costo);
  return true;
}
// una curva sola per tutto il giro, senza spigoli: i punti di `fronte` fino al rilascio e di `dopo` nella chiusura
const punti=(a)=>{ const D=a.wind+a.frusta, T=a.giroTiro.tutto, f=G.fronte.map(([u,m])=>[u*D,m==='t'?T:m<0?T+m:Math.min(m,T-0.7)]);
  return [...f,...G.dopo.map(([t,m])=>[D+t,m])]; };
export function mancaGirata(a){
  const P=a.giroTiro.punti||(a.giroTiro.punti=punti(a)), n=P.length, t=a.t;
  if(t>=P[n-1][0]) return 0;
  let i=0; while(i<n-2&&t>P[i+1][0]) i++;
  const m=j=>{ if(j===0||j===n-1) return 0; const s0=(P[j][1]-P[j-1][1])/(P[j][0]-P[j-1][0]), s1=(P[j+1][1]-P[j][1])/(P[j+1][0]-P[j][0]); return s0*s1>0?2*s0*s1/(s0+s1):0; };
  const h=P[i+1][0]-P[i][0], u=Math.max(0,(t-P[i][0])/h), u2=u*u, u3=u2*u;
  return (2*u3-3*u2+1)*P[i][1]+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*P[i+1][1]+(u3-u2)*h*m(i+1);
}
// il fronte del corpo durante la girata (angolo sul campo), o null
export function fronteGirata(p){ const a=p.act; return a?.giroTiro?a.giroTiro.da+a.giroTiro.verso*(a.giroTiro.tutto-mancaGirata(a)):null; }
// Il computer: chi ha estro, marcato stretto davanti alla porta, ogni tanto si gira a proteggere la palla, porta via l'uomo di due bracciate e tira.
// Una volta per possesso; se in G.via secondi l'occasione non viene, torna a giocare come sempre.
export function girataComputer(p,dt){
  const t=p.team, v=p.viaGirata;
  if(v&&(v.possT!==game.possT||game.time>v.fino||p.pressatoUntil>game.time)) p.viaGirata=null;
  // con l'uomo portato via aspetta di dare tutta la schiena alla porta
  const gx=goalX(t), dx=gx-p.x, d=Math.hypot(dx,p.z)||1, schiena=(p.fx*dx-p.fz*p.z)/d<-0.92&&!!p.viaGirata&&game.time>p.viaGirata.fino-G.via+0.45;
  if(girataPossibile(p)&&(p.viaGirata?schiena:t.girataT!==game.possT&&rnd()<dt*G.computer)){
    t.girataT=game.possT; p.viaGirata=null; p.motivoTiro='girata di schiena';
    return tiraGirata(p,null);
  }
  if(!p.viaGirata){
    if(t.girataT===game.possT||!saGirare(p)||p.freeThrow||p.act&&!p.act.done||p.pressatoUntil>game.time||(p.stamina??1)<G.fiato+0.1||ball.holdTime<0.4||
      d<G.da-0.5||d>G.a-0.9||Math.abs(p.z)>4) return false;
    // un uomo solo, addosso e dalla parte della porta
    let uno=0; for(const q of other(t).players) if(!q.isGK&&!q.excluded){ const x=q.x-p.x, z=q.z-p.z, l=Math.hypot(x,z)||1; if(l<2.2){ if(l>G.addosso||(x*dx-z*p.z)/(l*d)<0.5) return false; uno++; } }
    if(uno!==1||rnd()>=dt*G.prova) return false;
    t.girataT=game.possT; p.viaGirata={ possT:game.possT, fino:game.time+G.via };
  }
  p.target={ x:p.x-dx/d*2.5, z:p.z+p.z/d*2.5, sprint:false };
  return true;
}
