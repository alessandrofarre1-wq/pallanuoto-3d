// SCIVOLAMENTO DI FIANCO PER IL TIRO AL VOLO (v2.13, video di Ale del 26/12; Ale: «questo è un movimento che viene usato per effettuare il tiro al volo. Il
// giocatore scivola per eludere la marcatura e poi riceve e tira»). Chi sta fuori (posizioni 2, 3 e 4; 1 e 5 solo se dal punto d'arrivo vedono la porta) ed è
// marcato stretto, a uomo o in pressing, si distende di fianco e scivola di lato per un metro e mezzo verso l'acqua libera, con le anche avanti e la testa alta
// verso la palla; poi riporta le gambe sotto le anche, si mette dritto e alto e riceve, senza aspettare la palla da fermo. Chi ha la palla lo serve alla mano
// quando si alza e la linea è sicura; lui tira al volo (tiri.js avviaTiroAlVolo) oppure, se il marcatore è tornato, la tiene come dopo ogni altra ricezione.
// Uno alla volta per squadra e una volta per azione, dopo il giro palla, mai durante un'entrata, un blocco, uno schema, una controfuga, uno smarcamento o uno
// stacco del centroboa. Con l'uomo in più non si fa: lì i posti li muove già UOMO_MOVIMENTO. Nessun tasto nuovo: ad Ale lo fanno i compagni, con l'anello oro
// sul compagno libero e TIRO subito dopo PASSA per il tiro al volo (v1.72). Numeri: SCIVOLO_FIANCO in taratura.js. Disegno: grafica/scivolo-vista.js.
import { GW, HW, dist, rnd } from './costanti.js';
import { ball, ctrl, game, goalX, other } from './stato.js';
import { centroAttacco, postoAttacco } from './entrate.js';
import { inCostruzione, manUp, paritaPiena } from './ia.js';
import { doppio } from './lettura-difesa.js';
import { giroCompiuto } from './ritmo-attacco.js';
import { numeroPosizione } from './schemi.js';
import { azioneAperta } from './statistiche.js';
import { laneClear, passLaneRisk } from './tiri.js';
import { SCIVOLO_FIANCO as S } from './taratura.js';

const avversari=t=>other(t).players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo);
const inCorso=(s,t)=>!!s&&!s.fine&&s.possT===game.possT&&game.possTeam===t;
// la squadra attacca alla pari, schierata, non contro la zona a M (nelle zone 1-4 chi non torna resta in pressing sul suo uomo: lì vale), e non sta
// facendo un altro movimento
function libera(t){
  const a=t.appoggioChiesto;
  return game.state==='play'&&!game.penalty&&game.possTeam===t&&!t.contro&&!t.entrataAzione&&!t.preparaEntrata&&!t.blocco&&!t.rotazioneCentro&&!t.chiamataAttacco&&!doppio(t)&&
    !manUp(t)&&paritaPiena(t)&&other(t).defPlay!==3&&!t.players.some(q=>q.cut)&&!inCorso(t.smarca,t)&&!inCorso(t.stacco,t)&&
    !(a&&a.possT===game.possT&&game.time<=a.fino);
}
// Un movimento alla volta: mentre un compagno scivola, e nei «precede» secondi in cui la squadra sta per provarci, gli altri movimenti non cominciano
export function scivoloPrecede(t){ const N=t.scivoloNota; return inCorso(t.scivolo,t)||!!N&&N.vuole===true&&N.possT===game.possT&&game.possTeam===t&&game.time<N.fino; }
// Da lì una linea di tiro verso un palo è libera, senza contare il suo marcatore (che resta indietro)? È la stessa linea che poi serve per tirare al volo.
const lineaDiTiro=(t,x,z,def)=>[-1,1].some(l=>{
  const gx=goalX(t),dx=gx-x,dz=l*GW*.7-z,L2=dx*dx+dz*dz;
  return !avversari(t).some(q=>{ if(q===def) return false; const u=((q.x-x)*dx+(q.z-z)*dz)/L2; return u>.05&&u<.95&&Math.hypot(q.x-x-u*dx,q.z-z-u*dz)<.5; });
});
// Fuori (posizioni 1-5), alla distanza giusta dalla porta, con un avversario addosso: uno così può provarci
const strettoFuori=(t,p)=>{
  if(p.isGK||p.excluded||p.uscendo||p===ball.holder||p===centroAttacco(t)||p===ctrl&&!game.autoplay) return false;
  const n=numeroPosizione(postoAttacco(p)),dg=Math.hypot(goalX(t)-p.x,p.z);
  return n>=1&&n<=5&&dg>=S.porta[0]&&dg<=S.porta[1]&&avversari(t).some(q=>dist(q,p)<S.stretto);
};
export function scivoloDi(p){ const s=p?.team.scivolo; return s&&s.p===p&&!s.fine&&s.possT===game.possT?s:null; }
// Disteso di fianco: dalla partenza a quando arriva (s.su). Poi è dritto e aspetta la palla.
export const suFianco=p=>{ const s=scivoloDi(p); return !!s&&game.time<s.su&&!p.isGK&&!p.excluded&&!p.uscendo&&ball.holder!==p&&game.state==='play'; };
// Dove guarda il corpo: di fianco alla strada, dalla parte della porta (il petto è di traverso alla linea su cui scivola); da dritto, la porta
export function fronteFianco(p){ const s=scivoloDi(p); return game.time<s.su?[s.fx,s.fz]:[goalX(p.team)-p.x,-p.z]; }
export function aggiornaScivolo(t){
  const s=t.scivolo,h=ball.holder;
  if(s&&!s.fine){
    const p=s.p,arriva=ball.state==='flight'&&ball.kind==='pass'&&ball.target===p;
    // finisce (s.fine dice perché, per la sonda): la prende, non arriva la palla, cambia l'azione o lo prende in mano chi gioca
    const fine=h===p?'presa':s.possT!==game.possT?'possesso':p.excluded||p.uscendo?'fuori':h&&h.freeThrow?'fischio':p===ctrl&&!arriva&&!game.autoplay?'guidato':!libera(t)?'altro movimento':game.time>s.su+S.aspetta&&!arriva?'attesa':null;
    if(fine){ s.fine=fine; if(fine==='presa') s.presaT=p.ricevutoT; return; }      // presaT: la ricezione che chiude lo scivolamento (daScivolo)
    // è arrivato, oppure la palla è già partita per lui: riporta le gambe sotto le anche e si mette dritto
    if(game.time<s.su&&(arriva||Math.hypot(s.x-p.x,s.z-p.z)<S.arrivo)) s.su=game.time;
    return;
  }
  if(game.possTeam!==t) return;
  const N=t.scivoloNota||(t.scivoloNota={possT:-1,vuole:null,fino:0,poi:0});
  if(N.possT!==game.possT){ N.possT=game.possT; N.vuole=null; N.fino=0; N.poi=0; }
  if(N.vuole===false||s&&s.possT===game.possT||!libera(t)) return;      // una volta per azione
  // dopo il giro palla (i compagni di chi gioca non ne hanno uno da finire: dopo «eta» secondi d'azione)
  const az=azioneAperta(); if(!az||az.t!==t||az.tipo!=='parita') return;
  if(t.human&&!game.autoplay?game.time-az.t0<S.eta:!giroCompiuto(t)||inCostruzione(t)) return;
  // Si decide una volta, al primo momento libero dopo il giro: se ci si prova, per «precede» secondi entrate, blocchi, schemi e smarcamenti aspettano
  // (scivoloPrecede), poi la finestra si chiude e l'azione va avanti come sempre. Se fuori nessuno è marcato stretto non si aspetta nemmeno
  if(N.vuole===null){
    if(Math.min(game.shot,game.clock)<S.resta||s&&game.time-s.t0<S.pausa&&game.time>=s.t0||!t.players.some(p=>strettoFuori(t,p))){ N.vuole=false; return; }
    N.vuole=rnd()<S.voglia; N.fino=game.time+S.precede; if(!N.vuole) return;
  }
  if(game.time>=N.fino||Math.min(game.shot,game.clock)<S.resta){ N.vuole=false; return; }
  if(game.time<N.poi) return;
  N.poi=game.time+S.ogni;
  if(ball.state!=='held'||!h||h.team!==t||h.isGK||h.freeThrow||ball.holdTime<.1||h.act&&!h.act.done) return;
  if(avversari(t).some(q=>dist(q,h)<S.pressato)) return;      // chi ha la palla deve poterlo aspettare
  const gx=goalX(t),altri=avversari(t); let scelto=null,voto=-9;
  for(const p of t.players){
    if(p===h||p.isGK||p.excluded||p.uscendo||p.cut||p===ctrl&&!game.autoplay||p===centroAttacco(t)||p.stunUntil>game.time||(p.oriz||0)>.5) continue;
    const n=numeroPosizione(postoAttacco(p)); if(!(n>=1&&n<=5)) continue;
    const dg=Math.hypot(gx-p.x,p.z),dh=dist(p,h); if(dg<S.porta[0]||dg>S.porta[1]||dh<S.palla[0]||dh>S.palla[1]) continue;
    let def=null,dd=S.stretto; for(const q of altri){ const d=dist(q,p); if(d<dd){ dd=d;def=q; } }
    if(!def||def.stunUntil>game.time) continue;
    const fx=(gx-p.x)/dg,fz=-p.z/dg;
    for(const lato of [-1,1]){      // di lato rispetto alla porta: +1 alla sua destra guardando la porta
      const x=p.x-fz*lato*S.lato,z=p.z+fx*lato*S.lato,mx=(p.x+x)/2,mz=(p.z+z)/2;
      if(Math.abs(z)>HW-.6||(gx-x)*t.dir<2.3||Math.hypot(h.x-x,h.z-z)<S.palla[0]-.6||!laneClear(h,x,z,t,.5)) continue;
      // il passaggio verso il punto d'arrivo dev'essere sicuro già adesso, con il marcatore dov'è: si scivola via da lui e dalla sua linea
      const rischio=passLaneRisk(h,Object.assign(Object.create(p),{x,z})); if(rischio>=S.rischio) continue;
      let acqua=3,strada=3; for(const q of altri)if(q!==def){ acqua=Math.min(acqua,Math.hypot(q.x-x,q.z-z));strada=Math.min(strada,Math.hypot(q.x-mx,q.z-mz)); }
      if(acqua<S.acqua||strada<S.acqua*2/3||t.players.some(q=>q!==p&&!q.excluded&&(Math.hypot(q.x-x,q.z-z)<S.compagni||Math.hypot(q.x-mx,q.z-mz)<S.compagni*2/3))) continue;
      // da lì vede la porta: non troppo di lato (le posizioni 1 e 5 ferme sui 2 metri restano sotto) e con una linea di tiro libera
      const v=Math.abs(gx-x)/Math.hypot(gx-x,z); if(v<S.vede||!lineaDiTiro(t,x,z,def)) continue;
      // con le anche verso la palla, come nel video: così il marcatore resta dalla parte lontana e non taglia né il passaggio né il tiro
      const versoPalla=((h.x-p.x)*(x-p.x)+(h.z-p.z)*(z-p.z))/(dh*S.lato); if(versoPalla<S.versoPalla) continue;
      const w=v+Math.min(acqua,2.5)*.4+Math.hypot(def.x-x,def.z-z)*S.via-rischio+versoPalla*.3+(lato===(p.mano==='S'?-1:1)?S.mano:0);
      if(w>voto){ voto=w;scelto={p,def,x,z,lato,fx,fz}; }
    }
  }
  if(!scelto) return;
  N.fino=0;
  t.scivolo={ ...scelto, x0:scelto.p.x, z0:scelto.p.z, t0:game.time, su:game.time+S.dura, possT:game.possT, fine:false,
    reagisce:game.time+Math.max(.1,S.reagisce[0]-S.reagisce[1]*(scelto.def.st?.def??.5)) };
}
// Finché scivola punta oltre il punto d'arrivo, per non rallentare nell'ultimo metro (partita.js muoviVerso frena a 0,8 m dal bersaglio); da dritto, il punto
export function targetScivolo(p){
  const s=scivoloDi(p); if(!s) return null;
  if(game.time>=s.su) return { x:s.x, z:s.z };
  const k=.9/S.lato; return { x:s.x+(s.x-s.x0)*k, z:s.z+(s.z-s.z0)*k, deciso:true };
}
// Il marcatore guardava la palla: per un attimo resta dov'era (come sullo stacco del centroboa). Non vale per chi è guidato da chi gioca.
export const sorpresoDalloScivolo=(def,att)=>{ const s=scivoloDi(att); return !!s&&game.time<s.reagisce&&def!==ctrl; };
// Si può servire adesso? Dall'ultimo mezzo metro dello scivolamento, perché la palla arrivi mentre si alza (nel video il passaggio parte 0,3 s dopo l'inizio
// della salita): anello oro sul compagno e scelta del computer.
export function scivoloServibile(h){
  const s=h&&h.team.scivolo,m=s&&scivoloDi(s.p)?s.p:null;
  if(!m||m===h||h.isGK||ball.state!=='held'||ball.holder!==h||game.time<s.su&&Math.hypot(s.x-m.x,s.z-m.z)>S.servi||avversari(h.team).some(q=>dist(q,m)<S.libero)) return null;
  return laneClear(h,m.x,m.z,h.team,.5)&&passLaneRisk(h,m)<S.rischio?m:null;
}
// Chi ha la palla lo aspetta: finché scivola e per «intesa» secondi dopo che si è alzato non la fa girare, se da lui la linea verso il punto d'arrivo è
// libera e non ha un avversario addosso (entro «pressato» m)
export function attesaScivolo(h){
  const s=h.team.scivolo;
  return !!s&&!!scivoloDi(s.p)&&s.p!==h&&!h.isGK&&game.time<s.su+S.intesa&&laneClear(h,s.x,s.z,h.team,.5)&&!avversari(h.team).some(q=>dist(q,h)<S.pressato);
}
// Chi ha la palla ha cominciato il passaggio per lui: si alza subito, senza aspettare di essere arrivato (l'intesa con chi passa)
export function chiamaScivolo(m){ const s=scivoloDi(m); if(s&&game.time<s.su) s.su=game.time; }
// Ha appena ricevuto dopo lo scivolamento: può chiudere al volo. Vale solo la ricezione che chiude lo scivolamento («presa»): se era finito in un altro
// modo (non l'hanno servito in tempo, un fischio, un altro movimento) o se nella stessa azione riceve una seconda volta, è una ricezione come le altre.
export function daScivolo(p){
  const s=p.team.scivolo;
  return !!s&&s.p===p&&s.possT===game.possT&&ball.holder===p&&!!p.ricevutoPassaggio&&p.ricevutoT>=s.t0&&game.time-p.ricevutoT<S.tira&&
    (s.fine?s.fine==='presa'&&s.presaT===p.ricevutoT:true);
}
