// I COMPAGNI SI DISPONGONO ATTORNO A CHI GIOCA (v2.72, Ale 30/12: «io comando un giocatore in difesa che attacca l'uomo con la palla e il difensore
// comandato dall'AI viene a difendere con me sullo stesso uomo e perde il suo»; INTORNO in taratura.js). Chi gioca prende un uomo quando gli è addosso
// dalla parte della porta, o ci sta arrivando deciso. Da quel momento l'uomo è suo e gli altri cinque si dividono i cinque che restano, ognuno il più
// vicino: anche a catena, se così fanno tutti meno strada. Prima succedeva solo in pressing, un compagno alla volta; con le zone e la M mai. Vale
// anche quando chi gioca si allontana dal suo uomo e resta in mezzo: i compagni coprono i più pericolosi. Nessun corpo viene spostato.
import { ctrl, game, other, ownGoalX } from './stato.js';
import { dist } from './costanti.js';
import { INTORNO as N } from './taratura.js';
import { costoEmme, uomoAlTre } from './zona-emme.js';

const presente=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
const guida=t=>t.human&&!game.autoplay&&ctrl?.team===t&&presente(ctrl)&&game.time>=(ctrl.stunUntil||0)&&!(ctrl.rientro?.fino>game.time)?ctrl:null;
// Secondi che servono a p per arrivare addosso a q, se ci sta andando deciso; Infinity se va altrove.
function arrivo(p,q){
  const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1,v=((p.vx-(q.vx||0))*dx+(p.vz-(q.vz||0))*dz)/d,mia=Math.hypot(p.vx,p.vz);
  return v>N.deciso&&(p.vx*dx+p.vz*dz)/d>.85*mia?Math.max(0,d-N.presa)/v:Infinity;
}
// Dalla parte della porta, o almeno di fianco: conta la strada verso la porta, non solo la profondità (chi attacca dal lato, vicino al fondo, ci arriva di traverso).
function davanti(t,p,q){ const gx=ownGoalX(t)-q.x,gz=-q.z; return ((p.x-q.x)*gx+(p.z-q.z)*gz)/(Math.hypot(gx,gz)||1)>=-N.davanti; }
// L'uomo che chi gioca sta prendendo: chi ha la palla (o la sta per ricevere), oppure quello su cui si è fermato.
export function uomoPreso(t,palla){
  const p=guida(t);if(!p)return null;
  const vale=q=>presente(q)&&!q.freeThrow&&davanti(t,p,q);
  if(vale(palla)&&palla.team!==t&&(dist(p,palla)<=N.presa||arrivo(p,palla)<=N.arrivo))return palla;
  return other(t).players.filter(q=>vale(q)&&dist(p,q)<=N.presa).sort((a,b)=>dist(p,a)-dist(p,b))[0]||null;
}
// La divisione migliore: somma delle strade (una lunga pesa più di due corte), con un vantaggio per chi resta dov'è. «fisso» è l'uomo già preso.
function dividi(difensori,uomini,costo){
  let scelta=null,migliore=Infinity;const usati=new Set(),mappa=[];
  const prova=(i,somma)=>{
    if(somma>=migliore)return;
    if(i===difensori.length){migliore=somma;scelta=[...mappa];return;}
    for(const u of uomini)if(!usati.has(u)){usati.add(u);mappa[i]=u;prova(i+1,somma+costo(difensori[i],u));usati.delete(u);}
  };
  prova(0,0);return {scelta,totale:migliore};
}
// Restituisce le nuove coppie [difensore, uomo] che cambiano, oppure null. «s» è lo stato della difesa coordinata.
export function disponiIntorno(t,s,{uomoDi,centro,palla,trans,automatico,cambio,prof,peso}){
  const p=guida(t);if(!p){s.preso=s.lontano=null;return null;}
  const mio=uomoDi(p),preso=uomoPreso(t,palla),emme=t.defPlay===3;
  // Nella M chi va sul 3 con la palla fa il suo compito (aggredisce) e il compagno davanti al centroboa resta lì.
  const vale=preso&&preso!==mio&&(dist(p,mio)>N.lascia||!presente(mio))&&!(emme&&preso===uomoAlTre(other(t)));
  if(!vale)s.preso=null;
  else if(s.preso?.p!==p||s.preso.q!==preso)s.preso={p,q:preso,da:game.time};
  const via=!vale&&!trans&&presente(mio)&&prof(mio)<N.zona&&dist(p,mio)>N.perso&&!(emme&&costoEmme(p,mio,palla)<N.perso)&&!(arrivo(p,mio)<N.torna);
  if(!via)s.lontano=null; else if(s.lontano?.mio!==mio||s.lontano.p!==p)s.lontano={p,mio,da:game.time};
  const prende=vale&&game.time-s.preso.da>=(preso===palla?N.conferma:N.fermo),libera=via&&game.time-s.lontano.da>=N.via;
  if(!prende&&!libera)return null;
  const liberi=t.players.filter(d=>d!==p&&automatico(d)&&!cambio(d)&&presente(uomoDi(d)));
  if(prende&&t.players.some(d=>d!==p&&uomoDi(d)===preso&&!liberi.includes(d)))return null;
  const difensori=prende?liberi:[p,...liberi],uomini=[...liberi.map(uomoDi),mio].filter(u=>presente(u)&&!(prende&&u===preso));
  if(uomini.length!==difensori.length)return null;
  const costo=(d,u)=>{
    const m=emme?costoEmme(d,u,palla):dist(d,u)+N.dietro*Math.max(0,prof(d)-prof(u)),k=(d===p?N.guida:1)*peso(u);
    return k*Math.pow(m,1.5)-(uomoDi(d)===u?N.resta:0)+(u===centro&&uomoDi(d)!==u?N.centro:0);
  };
  const {scelta,totale}=dividi(difensori,uomini,costo);if(!scelta)return null;
  if(!prende&&difensori.reduce((n,d)=>n+costo(d,uomoDi(d)),0)-totale<N.guadagno){s.lontano.da=game.time;return null;}
  s.preso=s.lontano=null;
  const nuove=difensori.map((d,i)=>[d,scelta[i]]).filter(([d,u])=>uomoDi(d)!==u);
  if(prende)nuove.unshift([p,preso]);
  return nuove.length?nuove:null;
}
// Chi ha appena cambiato uomo e ne è lontano ci va a nuoto: non scivola piano sulle gambe.
export const deveArrivare=(p,u)=>p.nuovoUomo?.u===u&&game.time<p.nuovoUomo.fino&&dist(p,u)>N.arrivato;
