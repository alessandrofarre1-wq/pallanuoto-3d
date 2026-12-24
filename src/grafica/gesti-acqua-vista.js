// v1.84, i gesti in acqua (gesti-acqua.js) nel disegno. Solo disegno: palla, tempi e posizione li decide il gioco (p.ballW non cambia).
//  - dribbling (Majoni): presa sotto la palla, braccio in alto dalla parte opposta all'avversario, corpo sul fianco, tre trazioni dell'altro
//    braccio e gambata forte; negli ultimi istanti le spalle si aprono verso il dorso;
//  - sforbiciata: le gambe si aprono a forbice e si chiudono di colpo mentre la palla scivola avanti;
//  - sul dorso: corpo supino, braccia alternate, sguardo alla palla;
//  - passaggio rovesciato: mezza torsione del busto, il corpo resta nella direzione in cui nuotava.
import { VIS, clamp } from '../costanti.js';
import { ball, game } from '../stato.js';
import { staccoDi, suDorso } from '../gesti-acqua.js';
import { DRIBBLING, SFORBICIATA } from '../taratura.js';
import { evento } from './acqua-eventi.js';

const morbida=k=>k*k*(3-2*k), fra=(a,b,k)=>a+(b-a)*k;
export const SCARTO_VISTA=Object.freeze({ entra:.13, esce:.16, fianco:.85, alza:.34, trazioni:3 });
export const DORSO_BRACCIA=Object.freeze({ passo:7.5, alto:.42 });
export const ROVESCIATO_VISTA=Object.freeze({ busto:.62, max:1.25, testa:1.25, raddrizza:.16 });

/** Il gesto con la palla in corso e quanto pesa adesso (0-1); null se non c'è. */
export function scartoVista(p,tempo=game.time){
  const s=p.scarto; if(!s||s.possT!==game.possT||ball.holder!==p||p.act||p.charging) return null;
  const D=(s.tipo==='dribbling'?DRIBBLING:SFORBICIATA).durata, t=tempo-s.t0; if(t<0||t>=D) return null;
  const G=SCARTO_VISTA; if(s.fine&&s.fineT===undefined) s.fineT=tempo;
  const taglio=s.fineT===undefined?1:clamp(1-(tempo-s.fineT)/G.esce,0,1);
  return { tipo:s.tipo, u:t/D, t, contro:s.contro, peso:morbida(clamp(t/G.entra,0,1))*morbida(clamp((D-t)/G.esce,0,1))*morbida(taglio) };
}
/** Quanto il corpo disegnato è sul dorso per questi gesti (pose.js, dorsoVista). */
export const pesoSulDorso=p=>suDorso(p)?1:0;

/** Dribbling e sforbiciata: chiamata dopo la bracciata, a corpo disteso. */
export function posaScarto(p,V,T,braccio){
  const g=scartoVista(p); if(!g) return false;
  const e=T.oriz||0, k=g.peso*e; if(k<.001) return false;
  const lato=T.manoS?-1:1;      // il braccio che porta la palla
  if(g.tipo==='sforbiciata'){
    // due colpi: apre in fretta e chiude di colpo; la gamba di sopra va avanti, quella di sotto indietro
    const w=(g.u*2)%1, apre=w<.55?morbida(w/.55):1-morbida(clamp((w-.55)/.25,0,1));
    for(const s of [1,-1]){ const kn=V[s>0?'kR':'kL'], ft=V[s>0?'fR':'fL'], a=apre*k;
      kn[0]+=(s*lato>0?.30:-.02)*a; kn[2]+=s*.24*a; kn[1]+=(s*lato>0?.04:-.08)*a;
      ft[0]+=(s*lato>0?.24:.04)*a; ft[2]+=s*.42*a; ft[1]+=(s*lato>0?.03:-.10)*a; }
    // braccia lunghe: una spinge la palla, l'altra resta avanti finché le gambe chiudono
    for(const s of [1,-1]) braccio(s,[V[s>0?'sR':'sL'][0]+.50,V[s>0?'sR':'sL'][1]-.02,V[s>0?'sR':'sL'][2]-s*.05],[-.2,.5,s],[-.3,-.9,0],.05,k*.8*apre);
    const scarto=p.scarto; if(!scarto.schizzo&&g.u>.3){ scarto.schizzo=true; evento('costume',p.x-p.fx*1.0,0,p.z-p.fz*1.0,.75,-p.fx,-p.fz); }
    return true;
  }
  // corpo sul fianco: sale la spalla della palla; negli ultimi istanti si apre ancora, verso il dorso (scarto a dorso)
  const apre=morbida(clamp((g.u-.62)/.25,0,1))*(1-morbida(clamp((g.u-.88)/.12,0,1))), r=(SCARTO_VISTA.fianco+.35*apre)*k;
  const cy=(V.sL[1]+V.sR[1])/2, cz=(V.sL[2]+V.sR[2])/2, m=.2;
  for(const s of [1,-1]){ const v=V[s>0?'sR':'sL'], su=s===lato?1:-1; v[1]=fra(v[1],cy+su*m*Math.sin(r),k); v[2]=fra(v[2],cz+s*m*Math.cos(r),k); }
  V.head[1]+=.05*k; V.chest[1]+=.02*k; for(const j of ['sR','sL','eR','eL'])V[j][1]+=.03*k;
  // la palla sta dalla parte opposta a chi difende
  const q=g.contro, la=q?(-(q.x-p.x)*p.fz+(q.z-p.z)*p.fx):0, via=q?-Math.sign(la||lato)*clamp(Math.abs(la)*2,0,1):0;
  const sp=V[lato>0?'sR':'sL'];
  braccio(lato,[sp[0]+.27,sp[1]+SCARTO_VISTA.alza,sp[2]+.05*lato+.16*via],[-.35,-.2,lato],[.55,.8,.1*lato],-.05,k);
  T.pallaAlzata=k;
  // tre trazioni dell'altro braccio sotto il corpo; il recupero passa vicino al pelo dell'acqua
  const a=2*Math.PI*SCARTO_VISTA.trazioni*g.u, cs=Math.cos(a), sn=Math.sin(a), l=-lato, sl=V[l>0?'sR':'sL'];
  braccio(l,[sl[0]+.10+.42*cs,sl[1]+(sn>0?-.30*sn:.04*-sn),sl[2]+l*(sn>0?.02:.10)],[-.1,.2,l],sn>0?[-.85,-.5,.1*l]:[-.4,-.2,.8*l],.1,k);
  // gambata larga e forte
  const f=Math.sin(a*1.5)*k; V.kR[1]+=.05*f; V.kL[1]-=.05*f; V.fR[1]+=.09*f; V.fL[1]-=.09*f; V.fR[0]+=.06*f; V.fL[0]-=.06*f;
  T.testaGiro=q?clamp(-Math.atan2(la,(q.x-p.x)*p.fx+(q.z-p.z)*p.fz),-.7,.7)*k*.6:T.testaGiro;
  const passo=Math.floor(g.u*SCARTO_VISTA.trazioni); if(p.scarto.passoVista!==passo){ p.scarto.passoVista=passo;
    evento('bracciata',p.x+p.fx*.35-p.fz*l*.35,0,p.z+p.fz*.35+p.fx*l*.35,.8,p.fx,p.fz); }
  return true;
}

/** Braccia a dorso: una esce tesa, passa vicino all'orecchio ed entra dietro la testa, l'altra spinge sott'acqua verso il bacino. */
export function bracciaSulDorso(p,V,T,braccio,t){
  const k=(p.dorsoVista||0)*(1-(T.oriz||0)); if(!suDorso(p)||k<.02||ball.holder===p||p.act||p.charging) return false;
  if(ball.state==='flight'&&ball.kind==='pass'&&ball.target===p) return false;      // arriva la palla: le mani servono per quella
  const vel=clamp(Math.hypot(p.vx,p.vz)/1.1,0,1), peso=k*vel; if(peso<.02) return false;
  const G=DORSO_BRACCIA, vx=p.vx*p.fx+p.vz*p.fz, vz=-p.vx*p.fz+p.vz*p.fx, l=Math.hypot(vx,vz)||1, ax=vx/l, az=vz/l;      // verso in cui si va, nel sistema del corpo
  for(const s of [1,-1]){
    const a=t*G.passo+p.uid+(s>0?0:Math.PI), cs=Math.cos(a), sn=Math.sin(a), S=V[s>0?'sR':'sL'], fuori=sn>0;
    const av=.44*cs, y=fuori?G.alto*sn:-.20*-sn;
    braccio(s,[S[0]+ax*av,S[1]+y,S[2]+az*av+s*(fuori?.12:.24)],[0,-.6,s],fuori?[0,.1,s]:[-ax,-.4,-az],.04,peso);
    const mano=p.dorsoMani||(p.dorsoMani={}); if(mano[s]!==undefined&&mano[s]&&!fuori) evento('bracciata',p.x+(p.vx/(l*1))*.0+(ax*p.fx-az*p.fz)*.5*VIS,0,p.z+(ax*p.fz+az*p.fx)*.5*VIS,.5,0,0); mano[s]=fuori;
  }
  // lo sguardo resta sulla palla
  const dx=ball.x-p.x,dz=ball.z-p.z; T.testaGiro=clamp(-Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz),-.9,.9)*k;
  if(staccoDi(p)&&!staccoDi(p).schizzo){ staccoDi(p).schizzo=true; evento('ricaduta',p.x,0,p.z,.55); }      // si lascia andare sull'acqua
  return true;
}

/** Passaggio rovesciato: l'angolo del braccio nel sistema del destro e la mezza torsione del busto. */
export function angoloRovesciato(ang){
  // dietro le spalle dall'altra parte il braccio non arriva: se il compagno è quasi in linea si lancia dal lato della palla
  const a=ang<-2.55?ang+2*Math.PI:ang; return clamp(a,-2.1,3.0);
}
export const giroRovesciato=a=>clamp(-a*ROVESCIATO_VISTA.busto,-ROVESCIATO_VISTA.max,ROVESCIATO_VISTA.max);
// chi nuota non si raddrizza: il petto esce, il bacino scende e viene avanti, le gambe restano dietro
export function sollevaRovesciato(V,e,k){
  const w=e*k, su=ROVESCIATO_VISTA.raddrizza; if(w<.001) return;
  for(const j of ['chest','head','sR','sL','eR','eL','hR','hL']) V[j][1]+=su*w;
  for(const j of ['hip','kR','kL','fR','fL']){ V[j][0]+=.20*w; V[j][1]-=.12*w; }
}
