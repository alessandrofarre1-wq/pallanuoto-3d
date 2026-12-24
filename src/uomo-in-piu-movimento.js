// COME SI MUOVE CHI HA L'UOMO IN PIÙ (v1.77, David Hart «Power up your power play», mandato da Ale). Gli schemi (uomo-in-piu.js) dicono i
// posti; qui, intorno a quei posti:
//  1. chi riceve si muove subito con la palla, in verticale e rivolto alla porta, dove vede più porta: il difensore deve scegliere;
//  2. gli altri cinque cercano insieme l'acqua libera, cioè il nuovo centro del triangolo di difensori che li circonda;
//  3. la palla va a chi può tirare meglio, anche ai due davanti alla porta, che concludono appena la prendono.
// Regole 2026: nessuno senza palla davanti alla porta entro i 2 metri. Nessun numero casuale: i numeri stanno in UOMO_MOVIMENTO (taratura.js).
import { GW, HW, clamp } from './costanti.js';
import { ball, ctrl, game, goalX, other } from './stato.js';
import { UOMO_MOVIMENTO as U } from './taratura.js';
import { laneClear, passLaneRisk } from './tiri.js';
import { manUp, paloUomo } from './ia.js';

const spazioIn=(t,x,z)=>{ let s=99; for(const o of other(t).players) if(!o.excluded&&!o.isGK) s=Math.min(s,Math.hypot(o.x-x,o.z-z)); return s; };
// quanto è buono un tiro da questo punto, da 0 a 1: porta che si vede fra i difensori, angolo, distanza, spazio per caricare
export function valoreTiro(t,x,z){
  const gx=goalX(t),dx=Math.abs(gx-x),dg=Math.hypot(dx,z)||.1,da={x,z}; let vista=0;
  for(const k of [-.8,0,.8]) if(laneClear(da,gx,k*GW,t,U.corridoio)) vista++;
  return vista/3*clamp((dx/dg-.3)/.45,0,1)*clamp((U.lontano-dg)/4,0,1)*clamp((spazioIn(t,x,z)-.6)/1.2,0,1);
}
// posto libero intorno a [x,z]: il punto sul giro largo e stretto con il punteggio più alto. Restituisce il punto e il suo punteggio.
function cerca(t,base,ora,raggi,punti,minimo,massimo=99){
  let bs=-1e9,b=null; const gx=goalX(t);
  for(let k=0;k<=raggi.length*8;k++){
    const r=k?raggi[(k-1)>>3]:0,a=(k-1)*Math.PI/4,x=base.x+(k?Math.cos(a)*r:0),z=clamp(base.z+(k?Math.sin(a)*r:0),-HW+.6,HW-.6);
    const d=(gx-x)*t.dir; if(d<(Math.abs(z)<3.58?Math.max(2.1,minimo):1.6)||d>massimo) continue;
    const s=punti(x,z)-U.resta*Math.hypot(x-ora.x,z-ora.z);
    if(s>bs){ bs=s; b={x,z}; }
  }
  return b||base;
}
// 1. Chi ha la palla: appena riceve parte verso il punto intorno a lui da cui vede più porta, meglio se avanti. Il punto si rivede ogni
//    U.rivede s, così segue il difensore che esce; resta entro il giro largo dal suo posto, per non togliere acqua ai compagni.
export function puntoConPalla(p,slot){
  const t=p.team,gx=goalX(t); let s=p.spinta;
  if(!s||s.ricevuta!==p.ricevutoT) s=p.spinta={ricevuta:p.ricevutoT,dopo:0,x:p.x,z:p.z};
  if(game.time>=s.dopo){
    s.dopo=game.time+U.rivede;
    const largo=U.passi[U.passi.length-1]+.4,ora=Math.abs(gx-p.x);
    const b=cerca(t,p,s,U.passi,(x,z)=>Math.hypot(x-slot.x,z-slot.z)>largo?-9:
      valoreTiro(t,x,z)*U.tiro+Math.min(2,spazioIn(t,x,z))*U.spazio+U.avanti*(ora-Math.abs(gx-x))-(x===p.x&&z===p.z?.4:0),U.vicino);
    s.x=b.x; s.z=b.z;
  }
  return s;
}
// sta ancora avanzando e nessuno gli è uscito incontro: la palla parte quando un difensore è impegnato, o dopo U.tieni secondi
export const inSpinta=(p,vicino)=>manUp(p.team)&&!!p.spinta&&p.spinta.ricevuta===p.ricevutoT&&vicino>U.impegna&&ball.holdTime<U.tieni&&Math.hypot(p.spinta.x-p.x,p.spinta.z-p.z)>.3;
// 2. Gli altri: intorno al posto dello schema, dove il passaggio arriva, c'è spazio e si può tirare; lontano dai compagni.
export function acquaLibera(p,x,z,palo=false){
  const t=p.team,h=ball.holder?.team===t?ball.holder:ball.state==='flight'&&ball.kind==='pass'?ball.target:null;
  if(!h||h===p||p===ctrl&&t.human&&!game.autoplay) return null;
  let s=p.libera; if(!s||game.time<s.t0) s=p.libera={t0:game.time,dopo:0,x,z,bx:x,bz:z};
  // un posto nuovo dello schema si rivede subito, altrimenti ogni U.rivede s
  if(game.time>=s.dopo||Math.hypot(s.bx-x,s.bz-z)>.6){
    s.dopo=game.time+U.rivede; s.t0=game.time; s.bx=x; s.bz=z;
    // i due davanti alla porta restano scaglionati: quello dalla parte della palla esce, l'altro sta sulla linea (paloTarget in ia.js)
    const fondo=Math.abs(goalX(t)-x),fuori=palo&&z*h.z>0;
    const b=cerca(t,{x,z},p,palo?U.raggiPalo:U.raggi,(cx,cz)=>{
      let v=valoreTiro(t,cx,cz)*U.tiro+Math.min(palo?1.6:2.2,spazioIn(t,cx,cz))*U.spazio;
      const m={x:cx,z:cz,team:t,s:p.s}; if(laneClear(h,cx,cz,t,.6)) v+=U.linea*(1-Math.min(1,passLaneRisk(h,m)*2));
      for(const q of t.players) if(q!==p&&!q.isGK&&!q.excluded) v-=Math.max(0,U.compagni-Math.hypot(q.x-cx,q.z-cz))*(q===h?1.2:.8);
      return v;
    },fuori?fondo-U.scagliona:2.1,palo&&!fuori?Math.max(fondo,2.1)+U.scagliona:99);
    s.x=b.x; s.z=b.z;
  }
  return s;
}
// 3. Quanto vale in più un passaggio con l'uomo in più: il tiro che trova chi riceve, contro quello che ha già chi passa
export function premioUomo(p,m){
  const t=p.team,v=valoreTiro(t,m.x,m.z);
  return U.passaggio*v+(paloUomo(m)&&v>U.palo?U.alPalo:0);
}
// anello oro sotto il compagno a cui conviene passare adesso, come per gli schemi a uomini pari (grafica/render.js)
export const liberoConUomoInPiu=(p,m)=>!!p&&!!m&&manUp(p.team)&&Math.abs(goalX(p.team)-m.x)<8&&valoreTiro(p.team,m.x,m.z)>U.segnale&&laneClear(p,m.x,m.z,p.team,.55);
// chi riceve davanti alla porta con un tiro vero conclude subito, senza aspettare i secondi dello schema
export const tiraDalPalo=p=>manUp(p.team)&&paloUomo(p)&&valoreTiro(p.team,p.x,p.z)>U.palo;
