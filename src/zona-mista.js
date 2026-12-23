// ZONA (v1.75, manuale FIN «Dentro la pallanuoto», capitolo sul difensore del centroboa: zone 1, 2, 3 e 4; ZONA_MISTA in taratura.js).
// Sono difese miste: alcuni difensori «ritornano a zona», cioè si abbassano verso il centroboa e poi tornano fuori sul proprio uomo, gli
// altri restano in pressing. Zona 1: tornano quelli di 1, 2 e 3; zona 2: solo quello del 2; zona 3: 2, 3 e 4; zona 4: 3 e 4.
// Chi è lasciato più libero ha il tempo di servire il centroboa: perciò la linea fra la palla e il centroboa resta sempre coperta, o da
// uno che torna oppure, dove non c'è nessuno (palla alle ali, o al 2 e al 4 dalla parte della zona), dal marcatore che gli passa davanti.
// Prima della v1.75 la zona era una sola: tutti un po' più larghi, il marcatore sempre dietro e un uomo «lasciato». La palla arrivava al
// centroboa in 85 azioni su 100, più del doppio che in pressing.
import { clamp, dist } from './costanti.js';
import { centroAttacco } from './entrate.js';
import { uomoDi } from './ia.js';
import { ball, ctrl, game, other, ownGoalX } from './stato.js';
import { entra, numeroInAttacco } from './zona-emme.js';
import { ZONA_MISTA as Z } from './taratura.js';

// Il numero di chi sta sul perimetro. Con il falso centro il posto del 6 è fuori: chi lo occupa ha il numero del posto lasciato dal centroboa.
function numero(q){ const n=numeroInAttacco(q),boa=n===6?centroAttacco(q.team):null; return boa&&boa!==q?numeroInAttacco(boa):n; }
const presente=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
export const ZONE=Object.freeze({ 1:Object.freeze([1,2,3]), 2:Object.freeze([2]), 3:Object.freeze([2,3,4]), 4:Object.freeze([3,4]) });
// Il marcatore sta davanti con la palla alle ali, sempre nella zona 2, e con la palla al 2 nella zona 1 o al 4 nella zona 4 (le frecce
// curve delle figure). Negli altri casi sta dietro e la linea del passaggio la copre uno di quelli che tornano.
export const marcatoreDavanti=(n,palla)=>palla===1||palla===5||n===2||n===1&&palla===2||n===4&&palla===4;
// Quota di strada dal proprio uomo al centroboa: di meno se il prossimo passaggio può essere per lui, di più con la palla lontana.
export const quotaTorna=(n,palla)=>Z.torna[palla===null?1:Math.abs(palla-n)===1?0:1];

// Quale zona: quella che lascia più liberi i tiratori meno pericolosi (uno molto forte pesa più della media: è lui che tirerà); con un
// centroboa forte conviene farne tornare di più. «pericolo» è la bravura al tiro da quel posto (ia.js).
export function scegliZona(t,pericolo){
  if(ZONE[t.zonaScelta])return t.zonaScelta;
  const att=other(t),boa=centroAttacco(att),per={},V=Z.voglia;
  for(const q of att.players)if(presente(q)&&q!==boa)per[numero(q)]=pericolo(q);
  const forte=boa?clamp(((boa.s.frz+boa.s.pot)/2-V.da)/V.fino,0,1):0;
  let scelta=null,migliore=Infinity;
  for(const [n,torna] of Object.entries(ZONE)){
    const v=torna.filter(k=>per[k]!==undefined);if(!v.length)continue;
    const media=v.reduce((s,k)=>s+per[k],0)/v.length,voto=media+V.forte*(Math.max(...v.map(k=>per[k]))-media)-forte*V.uomo*v.length-(t.zona?.n===+n?V.tiene:0);
    if(voto<migliore){migliore=voto;scelta=+n;}
  }
  return scelta||3;
}
// Lo stato della zona, un fotogramma alla volta: chi torna, chi sta sulla linea del passaggio, se il marcatore deve stare davanti.
export function aggiornaZona(t,h,pericolo){
  const att=other(t),boa=centroAttacco(att);
  if(t.defPlay!==1||game.possTeam!==att||!presente(boa)){ t.zona=null; return; }
  if(!t.zona||t.zona.possT!==game.possT||game.time>=t.zona.rivede||ZONE[t.zonaScelta]&&t.zona.n!==t.zonaScelta)
    t.zona={n:scegliZona(t,pericolo),possT:game.possT,rivede:game.time+Z.rivede,linea:t.zona?.linea||null,nuova:true};
  const z=t.zona,nb=h&&h!==boa?numero(h):null,ogx=ownGoalX(t),dir=t.dir;
  // chi si è infilato davanti alla porta si marca e basta: da lì non lo si lascia per coprire il centroboa
  const dentro=q=>Math.abs(q.x-ogx)<Z.dentro[0]&&Math.abs(q.z)<Z.dentro[1];
  z.uomini=att.players.filter(q=>presente(q)&&q!==boa&&!dentro(q)&&ZONE[z.n].includes(numero(q)));
  z.palla=nb;
  const p=z.uomini.map(pericolo),media=p.reduce((s,v)=>s+v,0)/(p.length||1);
  z.basso=new Map(z.uomini.map((q,i)=>[q,clamp((media-p[i])/Z.divario,-1,1)]));      // da chi tira peggio ci si abbassa di più
  z.davanti=marcatoreDavanti(z.n,nb);
  // Altrimenti sulla linea del passaggio, a «linea» m dal centroboa, va il più vicino fra chi torna; resta lui finché la palla è lì.
  z.punto=null;
  if(z.davanti||(boa.x-ogx)*dir>Z.boaFuori||Math.abs(boa.z)>3.2){ z.linea=null; return; }
  const palla=h===boa?{x:boa.x+dir*3,z:boa.z}:h||ball,dx=palla.x-boa.x,dz=palla.z-boa.z,l=Math.hypot(dx,dz)||1,r=Math.min(Z.linea,l*.5);
  z.punto={x:ogx+dir*clamp((boa.x-ogx)*dir+dx*dir/l*r,1.4,6),z:boa.z+dz/l*r};
  const vale=d=>{ const u=presente(d)&&(d!==ctrl||game.autoplay)?uomoDi(d):null; return !!u&&u!==h&&z.uomini.includes(u)&&!entra(u,ogx,dir); };
  if(z.linea?.h!==h||!vale(z.linea.p))z.linea=t.players.filter(vale).map(d=>({p:d,h,m:dist(d,z.punto)})).sort((a,b)=>a.m-b.m)[0]||null;
}
// Chi torna esce sul suo uomo appena il passaggio è per lui: a nuoto, fra lui e la porta, spostato verso il centroboa se quel passaggio è
// scoperto. «lasciato» = l'uomo che si lascia tirare: gli si va incontro lo stesso, ma ci si ferma un po' prima.
export function esceSuUomo(p,u,h,gap,dx,dz){
  const t=p.team;if(u!==h||!tornaAZona(t,u))return null;
  const l=Math.hypot(dx,dz)||1,x=u.x+dx/l*gap,z=u.z+dz/l*gap,m=Math.hypot(x-p.x,z-p.z);
  return m>Z.esce?{x,z,sprint:true,deciso:true,nuota:true,zona:'esce'}:null;
}
export const tornaAZona=(t,u)=>t.defPlay===1&&!!t.zona?.uomini?.includes(u);

// Posto del difensore p sul suo uomo u con la palla a h. null = si marca (in pressing chi non torna, da vicino chi ha la palla).
export function postoZona(p,u,h){
  const t=p.team,z=t.zona,ogx=ownGoalX(t),dir=t.dir,boa=centroAttacco(other(t));
  if(!z||u===h||!presente(boa)||!tornaAZona(t,u)||entra(u,ogx,dir)||(boa.x-ogx)*dir>Z.boaFuori||Math.abs(boa.z)>3.2)return null;
  if(z.punto&&z.linea?.p===p)return {...z.punto,zona:'linea',guarda:true};
  // Gli altri si abbassano sulla strada fra il loro uomo e il centroboa: meno se il prossimo passaggio può essere per lui, di più se la
  // palla è lontana e se il loro uomo tira peggio degli altri. Tornano fuori appena parte il passaggio per il loro uomo (h è già chi riceve).
  const k=(h===boa?Z.torna[2]:quotaTorna(numero(u),z.palla))+Z.dipiu*(z.basso.get(u)||0);
  const dx=boa.x-u.x,dz=boa.z-u.z,l=Math.hypot(dx,dz)||1,m=Math.max(0,Math.min(l*k,l-Z.boa));
  return {x:u.x+dx/l*m,z:u.z+dz/l*m,zona:'torna',guarda:true};
}
