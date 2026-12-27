// GESTI IN ACQUA (v1.84, lista di Ale del 24/12). Fonti: fondamentali di Majoni (dribbling, scarto a dorso, sforbiciata, mezza rovesciata e
// passaggio sul dorso), manuale FIN (dribbling, smarcamento con una bracciata a dorso), Mistrangelo (il centroboa anticipato si rovescia sul
// dorso verso l'acqua libera). Nessun tasto nuovo: ogni gesto parte nel momento in cui serve.
//  - SPRINT con la palla e un avversario davanti: DRIBBLING, dal lato della levetta (dritta: dove c'è più acqua);
//  - SPRINT con la palla e l'avversario alle spalle: SFORBICIATA;
//  - PASSA in controfuga verso chi arriva libero da dietro, con l'avversario addosso: PASSAGGIO ROVESCIATO, senza girare il corpo (raro, v1.89);
//  - chi torna fuori dal contromovimento e il centroboa anticipato nuotano SUL DORSO guardando la palla.
// Regole 2026: chi nuota con la palla non la «tiene» (2.18), quindi ostacolarlo resta espulsione; le gambe non toccano mai l'avversario.
import { DIFF, HW, clamp, dist, rnd } from './costanti.js';
import { ball, ctrl, fight, game, goalX, other } from './stato.js';
import { centroAttacco } from './entrate.js';
import { difensoreCentro, leggiCentro } from './centroboa.js';
import { manUp, paritaPiena } from './ia.js';
import { doppio } from './lettura-difesa.js';
import { faseSmarcamento } from './smarcamento.js';
import { laneClear, passLaneRisk } from './tiri.js';
import { pallaDirottata } from './palla-a-fianco.js';
import { scivoloPrecede } from './scivolo-fianco.js';
import { estro, vivacita } from './estro.js';
import { DRIBBLING as D, ESTRO, PASSAGGI, PRESA, ROVESCIATO as R, SERVIZIO_BOA, SFORBICIATA as F, STACCO as S, pesata } from './taratura.js';

const avversari=p=>other(p.team).players.filter(q=>!q.isGK&&!q.excluded&&!q.uscendo);
const nuotaConLaPalla=p=>ball.holder===p&&game.state==='play'&&!game.penalty&&!p.isGK&&!p.excluded&&!p.uscendo&&!p.freeThrow&&!p.charging&&
  !(p.act&&!p.act.done)&&!p.girata&&!(fight.active&&fight.boa===p)&&!(p.stunUntil>game.time)&&!(p.pressatoUntil>game.time);

// ---------- DRIBBLING E SFORBICIATA ----------
const durata=s=>(s.tipo==='dribbling'?D:F).durata;
export function scartoInCorso(p){
  const s=p.scarto;
  return s&&!s.fine&&s.possT===game.possT&&game.time>=s.t0&&game.time-s.t0<=durata(s)?s:null;
}
const riposato=p=>!p.scarto||p.scarto.possT!==game.possT||game.time-p.scarto.t0>(p.scarto.tipo==='dribbling'?D:F).pausa;
// l'avversario davanti a chi nuota, alla distanza giusta
function davanti(p,ux,uz){
  let best=null,bd=D.a;
  for(const q of avversari(p)){ const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);
    if(l>=D.da&&l<bd&&(dx*ux+dz*uz)/l>D.davanti&&!(q.stunUntil>game.time)){ bd=l;best=q; } }
  return best;
}
const inseguitore=(p,ux,uz)=>avversari(p).find(q=>{ const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);return l>=F.da&&l<=F.a&&(dx*ux+dz*uz)/l<F.dietro; });
const troppoVicino=p=>avversari(p).some(q=>dist(q,p)<F.da);
// Chi salta l'uomo: Velocità e Passaggio contro Difesa. Più facile se l'avversario gli viene incontro (Majoni: si scarta chi attacca la palla).
export function probabilitaDribbling(p,q){
  const dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1,incontro=clamp((q.vx*dx+q.vz*dz)/l/1.2,0,1);
  return clamp(D.riesce+D.bravura*(pesata((p.s.vel+p.s.pas)/2)-pesata(q.s.dif))/59+D.incontro*incontro+ESTRO.riesce*(estro(p.scheda)-.4)-(q.team.human?0:(DIFF()-1)*.5)-(p.stamina<.3?.1:0),D.limiti[0],D.limiti[1]);
}
function avviaDribbling(p,q,lato){
  const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;
  p.scarto={ tipo:'dribbling', t0:game.time, possT:game.possT, contro:q, lato, ax:dx/l, az:dz/l, riesce:rnd()<probabilitaDribbling(p,q), deciso:false, fine:false };
  p.stamina=Math.max(0,p.stamina-D.fiato);
  return 'dribbling';
}
function avviaSforbiciata(p){
  p.scarto={ tipo:'sforbiciata', t0:game.time, possT:game.possT, lato:1, fine:false };
  p.stamina=Math.max(0,p.stamina-F.fiato);
  return 'sforbiciata';
}
// Da che lato si passa: dove c'è acqua, senza altri avversari o compagni, il più vicino possibile alla porta. 0 = da nessuna parte.
function latoLibero(p,q){
  const t=p.team,gx=goalX(t),dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1; let lato=0,voto=-99;
  for(const v of [-1,1]){
    const x=q.x-dz/l*v*D.fianco+dx/l,z=q.z+dx/l*v*D.fianco+dz/l;
    if(Math.abs(z)>HW-.7||(gx-x)*t.dir<2.2||avversari(p).some(o=>o!==q&&Math.hypot(o.x-x,o.z-z)<D.altri)||t.players.some(o=>o!==p&&!o.excluded&&Math.hypot(o.x-x,o.z-z)<1.3)) continue;
    const w=-Math.hypot(gx-x,z); if(w>voto){ voto=w;lato=v; }
  }
  return lato;
}
// Tocco di SPRINT di chi porta palla: (dx,dz) è la levetta. Il lato lo sceglie la levetta; con la levetta dritta sull'avversario, l'acqua libera.
export function iniziaScarto(p,dx,dz){
  const m=Math.hypot(dx,dz);
  if(m<.4||!nuotaConLaPalla(p)||!riposato(p)||p.stamina<.08) return null;
  const ux=dx/m,uz=dz/m,q=davanti(p,ux*.5+p.fx*.5,uz*.5+p.fz*.5)||davanti(p,ux,uz);
  if(q){
    const qx=q.x-p.x,qz=q.z-p.z,a=Math.atan2(qx*uz-qz*ux,qx*ux+qz*uz);
    return Math.abs(a)<=D.giro[1]?avviaDribbling(p,q,Math.abs(a)<D.giro[0]&&latoLibero(p,q)||Math.sign(a)||1):null;
  }
  return (p.oriz||0)>.4&&inseguitore(p,p.fx,p.fz)&&!troppoVicino(p)?avviaSforbiciata(p):null;
}
// La strada intorno all'avversario: gli si passa a fianco e poi si torna liberi. null = decide chi nuota.
export function guidaScarto(p,ix=null,iz=0){
  const s=scartoInCorso(p); if(s?.tipo!=='dribbling'||s.deciso&&!s.riesce) return null;
  if(ix!==null){ const m=Math.hypot(ix,iz); if(m<.2||(ix*s.ax+iz*s.az)/m<-.35){ s.fine=true; return null; } }      // levetta lasciata o tirata indietro
  const q=s.contro, nx=-s.az*s.lato, nz=s.ax*s.lato, oltre=(p.x-q.x)*s.ax+(p.z-q.z)*s.az;
  if(oltre>.15) return null;
  const x=q.x+nx*D.fianco+s.ax*.5-p.x, z=q.z+nz*D.fianco+s.az*.5-p.z, l=Math.hypot(x,z)||1;
  return [x/l,z/l];
}
// Ogni fotogramma, prima di nuotare: decide il dribbling e restituisce la spinta (1 = nessuna).
export function passoScarto(p){
  const s=scartoInCorso(p); if(!s) return 1;
  if(ball.holder!==p||game.state!=='play'||p.act&&!p.act.done||p.charging||p.excluded){ s.fine=true; return 1; }
  const u=(game.time-s.t0)/durata(s);
  if(s.tipo==='sforbiciata') return 1+(F.spinta-1)*(1-u*u);
  if(!s.deciso&&game.time-s.t0>=D.esito){
    s.deciso=true; const q=s.contro;
    if(s.riesce){
      // come sulla finta: chi abbocca resta un attimo senza spinta; il giocatore guidato da Ale no
      if(q!==ctrl){ q.stunUntil=Math.max(q.stunUntil||0,game.time+D.ferma); q.tackleCD=Math.max(q.tackleCD||0,D.ferma+.3); }
    } else {
      if(dist(q,p)<1.35&&rnd()<D.persa){ s.fine=true; pallaDirottata(q,p,Math.sign(-(q.x-p.x)*p.fz+(q.z-p.z)*p.fx)||1,false); return 1; }
      p.mezzaBracciata=game.time+.4;
    }
  }
  return s.deciso&&!s.riesce?1:D.spinta;
}
// Il computer salta l'uomo quando davanti ne ha uno solo e oltre c'è acqua; se è inseguito stacca con la sforbiciata.
export function scartoComputer(p,dt,punta=true){
  if(p===ctrl) return null;
  const s=p.scarto, verso=g=>({ x:p.x+g[0]*3, z:clamp(p.z+g[1]*3,-HW+.5,HW-.5), sprint:true, deciso:true });
  if(scartoInCorso(p)){ const g=guidaScarto(p); if(g) return verso(g); }
  // saltato l'uomo si va in porta: prima di guardare i compagni si prende l'acqua appena guadagnata
  if(s?.riesce&&s.deciso&&!s.fine&&s.possT===game.possT&&game.time-s.t0<D.durata+D.prosegue){
    const x=goalX(p.team)-p.x,l=Math.hypot(x,p.z)||1;
    if(l>D.tiro&&!davanti(p,x/l,-p.z/l)) return verso([x/l,-p.z/l]);
  }
  if(!punta||(p.oriz||0)<.4||!riposato(p)||p.stamina<.2||!nuotaConLaPalla(p)) return null;
  if(p.fx*p.team.dir<.1) return null;
  const q=davanti(p,p.fx,p.fz);
  if(q){
    if(dist(q,p)<D.computerDa||rnd()>=dt*D.computer*(.5+(pesata((p.s.vel+p.s.pas)/2)-40)/59)*vivacita(p)) return null;
    const lato=latoLibero(p,q);
    if(lato){ avviaDribbling(p,q,lato); return verso(guidaScarto(p)); }
  } else if(inseguitore(p,p.fx,p.fz)&&!troppoVicino(p)&&rnd()<dt*F.computer) avviaSforbiciata(p);
  return null;
}

// ---------- SUL DORSO ----------
export function staccoDi(p){ const s=p?.team.stacco; return s&&s.p===p&&!s.fine&&s.possT===game.possT?s:null; }
// Chi nuota sul dorso guardando la palla: il centroboa che si stacca e chi torna fuori dal contromovimento (FIN: qualche bracciata e poi una a dorso).
export const suDorso=p=>!p.isGK&&!p.excluded&&!p.uscendo&&ball.holder!==p&&game.state==='play'&&(!!staccoDi(p)||p!==ctrl&&faseSmarcamento(p)===2);
export function fronteSulDorso(p){
  const bx=ball.x-p.x,bz=ball.z-p.z,b=Math.hypot(bx,bz)||1; if(!staccoDi(p)) return [bx,bz];
  // il centroboa si apre: vede la palla e ha la porta di fianco, così può chiudere al volo
  const gx=goalX(p.team)-p.x,g=Math.hypot(gx,p.z)||1,x=bx/b+gx/g*1.15,z=bz/b-p.z/g*1.15;
  return Math.hypot(x,z)>.35?[x,z]:[-bz/b*staccoDi(p).lato,bx/b*staccoDi(p).lato];
}
// STACCO DEL CENTROBOA: il marcatore gli sta davanti da un po', lui si lascia andare sul dorso di lato, dove c'è acqua e dove la palla passa.
export function aggiornaStacco(t){
  const s=t.stacco,b=centroAttacco(t),h=ball.holder;
  const valido=game.state==='play'&&!game.penalty&&game.possTeam===t&&!!b&&!b.isGK&&!b.excluded&&!b.uscendo&&!b.cut&&!t.contro&&!t.entrataAzione&&!t.blocco&&
    !t.rotazioneCentro&&!doppio(t)&&!manUp(t)&&paritaPiena(t);
  if(s&&!s.fine){
    const arriva=ball.state==='flight'&&ball.kind==='pass'&&ball.target===b;
    if(!valido||s.p!==b||s.possT!==game.possT||h===b||b===ctrl&&!arriva||game.time-s.t0>S.dura&&!arriva) s.fine=true;
    return;
  }
  if(!valido||b===ctrl||ball.state!=='held'||h?.team!==t||h===b||h.isGK||h.freeThrow){ t.anticipatoDal=undefined; return; }
  if(scivoloPrecede(t)) return;      // v2.13: non mentre un compagno scivola di fianco (scivolo-fianco.js)
  const def=difensoreCentro(b),prof=(goalX(t)-b.x)*t.dir;
  if(!def||def.stunUntil>game.time||dist(def,b)>1.6||prof<S.profondita[0]-.4||prof>5||Math.abs(b.z)>3||leggiCentro(b,def,h).tipo!=='anticipo'){ t.anticipatoDal=undefined; return; }
  t.anticipatoDal??=game.time;
  const d=dist(h,b);
  if(game.time-t.anticipatoDal<S.attesa||s?.possT===game.possT&&game.time-s.t0<S.pausa||ball.holdTime<.1||ball.holdTime>3||d<S.palla[0]||d>S.palla[1]) return;
  const ux=(b.x-h.x)/d,uz=(b.z-h.z)/d,gk=other(t).players[0]; let scelto=null,voto=-9;
  for(const lato of [-1,1]){
    const x=goalX(t)-t.dir*clamp((goalX(t)-(b.x-uz*lato*S.lato))*t.dir,S.profondita[0],S.profondita[1]),z=b.z+ux*lato*S.lato;
    if(Math.abs(z)>3.2||!laneClear(h,x,z,t,.5)||gk&&!gk.excluded&&Math.hypot(gk.x-x,gk.z-z)<PRESA.portiere+SERVIZIO_BOA.portiereMargine) continue;
    let acqua=3; for(const q of other(t).players)if(q!==def&&!q.isGK&&!q.excluded)acqua=Math.min(acqua,Math.hypot(q.x-x,q.z-z));
    if(acqua<S.acqua||t.players.some(q=>q!==b&&!q.excluded&&Math.hypot(q.x-x,q.z-z)<1.3)) continue;
    const w=Math.min(acqua,2)+Math.hypot(def.x-x,def.z-z)-Math.abs(z)*.35; if(w>voto){ voto=w;scelto={x,z,lato}; }
  }
  if(!scelto) return;
  t.stacco={ p:b, def, ...scelto, x0:b.x, z0:b.z, t0:game.time, possT:game.possT, fine:false, reagisce:game.time+Math.max(.1,S.reagisce[0]-S.reagisce[1]*(def.st?.def??.5)) };
}
export function targetStacco(p){ const s=staccoDi(p); return s?{ x:s.x, z:s.z, sprint:true, deciso:true }:null; }
// Il marcatore guardava la palla: per un attimo resta dov'era. Vale anche per il computer contro Ale, non per chi Ale guida.
export const sorpresoDalloStacco=(def,boa)=>{ const s=staccoDi(boa); return !!s&&s.def===def&&game.time<s.reagisce; };
// Si può servire adesso? Anello oro sull'acqua e scelta del computer.
export function staccoServibile(h){
  const s=h&&h.team.stacco,m=s&&staccoDi(s.p)?s.p:null;
  if(!m||m===h||ball.state!=='held'||ball.holder!==h||game.time-s.t0<.25||dist(m,s.def)<S.libero) return null;
  return laneClear(h,m.x,m.z,h.team,.5)&&passLaneRisk(h,m)<S.rischio?m:null;
}
// Chi ha appena ricevuto dallo stacco chiude al volo se il marcatore non è tornato fra lui e la porta.
export function daStacco(p){
  const s=p.team.stacco;
  return !!s&&s.p===p&&s.possT===game.possT&&p.ricevutoPassaggio&&p.ricevutoT>=s.t0&&game.time-p.ricevutoT<S.tira&&p.ricevutoT-s.t0<S.dura+1;
}

// ---------- PASSAGGIO ROVESCIATO ----------
// Raro (v1.89): in controfuga, chi nuota con l'avversario addosso lascia la palla a chi arriva libero da dietro. In tutti gli altri casi chi passa
// si gira e guarda il compagno (frontePassaggio).
export function vaRovesciato(p,aim){
  if(!aim||p.isGK||p.freeThrow||game.penalty||!p.team.contro||fight.active&&fight.boa===p) return false;
  if((p.oriz||0)<.5||Math.hypot(p.vx,p.vz)<R.corsa||game.time-(p.team.rovesciatoT??-99)<R.pausa) return false;
  const dx=aim[0]-p.x,dz=aim[1]-p.z,d=Math.hypot(dx,dz); if(d<1.5||d>R.lontano) return false;
  // con la levetta già verso il compagno il corpo ha appena cominciato a girare: vale il verso in cui nuotava
  const v=p.pernoDa&&game.time-p.pernoDa.t<.3?p.pernoDa:{ x:p.fx, z:p.fz }, a=Math.acos(clamp((v.x*dx+v.z*dz)/d,-1,1))*180/Math.PI;
  if(a<R.angolo) return false;
  let press=99,libero=99; for(const q of avversari(p)){ press=Math.min(press,dist(q,p)); libero=Math.min(libero,Math.hypot(q.x-aim[0],q.z-aim[1])); }
  return press<R.pressato&&libero>R.libero;
}
/** Verso di chi passa (v1.89): la porta se così vede il compagno, se no si gira quanto basta per averlo entro PASSAGGI.guarda gradi dal petto. */
// v2.11: «verso» = un punto a cui si pensa di passare prima che il gesto parta (chi torna dritto dopo lo scivolamento all'indietro, scivola-indietro.js)
export function frontePassaggio(p,verso){
  const gx=goalX(p.team)-p.x,gz=-p.z,aim=verso||p.act?.aim; if(!aim) return [gx,gz];
  const mx=aim[0]-p.x,mz=aim[1]-p.z,a=Math.atan2(gx*mz-gz*mx,gx*mx+gz*mz),oltre=Math.abs(a)-PASSAGGI.guarda*Math.PI/180; if(oltre<=0) return [gx,gz];
  const g=Math.sign(a)*oltre,c=Math.cos(g),s=Math.sin(g); return [gx*c-gz*s,gx*s+gz*c];
}
