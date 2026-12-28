// SCIVOLAMENTO DI FIANCO, DISEGNO (v2.13, video di Ale del 26/12; il gioco decide chi lo fa e quando in scivolo-fianco.js). Chi scivola per il tiro al volo
// si distende su un fianco appena sotto il pelo dell'acqua: le anche e le gambe vanno avanti, verso dove scivola, la testa resta indietro, dritta e fuori,
// e guarda la palla; la spalla dalla parte in cui va è quella di sopra e rompe il pelo dell'acqua. La gamba di sopra è lunga verso dove va, poco sotto
// l'orizzontale, con una piccola forbice; quella di sotto è piegata sotto il corpo e calcia (mezza bicicletta, un colpo ogni 0,9 s). Il braccio di sotto è
// disteso sotto l'acqua dalla parte da cui viene e rema; quello di sopra è raccolto davanti al petto, sotto il mento. Poi, in un movimento solo, le gambe
// tornano sotto le anche, il busto si raddrizza e il braccio sale a prendere la palla: da lì continuano l'attesa e il tiro al volo che c'erano già.
// Solo disegno: posizione, fronte, palla e tempi li decide il gioco (p.ballW non cambia). Quando nessuno scivola non cambia niente.
import { VIS, clamp } from '../costanti.js';
import { ball } from '../stato.js';
import { scivoloDi, suFianco } from '../scivolo-fianco.js';
import { evento } from './acqua-eventi.js';
import { JK, L1, L2, ik } from './pose.js';

// entra, esce: secondi per distendersi e per rimettersi dritto (nel video le gambe partono in 0,4-0,5 s e il busto si raddrizza in circa 0,55 s); presto:
// secondi per rimettersi dritto quando la palla è già in volo verso di lui; piega: rad di cui il busto si corica (nel video 55-65° dalla verticale); perno:
// punto del busto, dal petto (0) al bacino (1), attorno a cui si corica: il petto va indietro, le anche avanti; su: unità del corpo di cui il perno sale,
// perché la testa resti fuori con il mento sull'acqua; testa: rad al massimo di cui la testa gira verso la palla; calcio: secondi di un colpo della gamba di
// sotto; rema: unità del corpo di cui la mano di sotto va e viene; schizzo: forza dell'acqua mossa quando comincia ad alzarsi (acqua-eventi.js); sale:
// secondi in cui, con la palla in volo verso di lui, il corpo sale alla presa del tiro al volo (il passaggio corto vola 0,2-0,3 s); largo: unità del corpo
// (1 = 1,1 m) a cui la mano di sopra resta dalle braccia e dal busto di chi lo marca; sposta: unità di cui si sposta, al massimo, per restarci; scansa: unità
// al secondo, al massimo, con cui lo fa; vede: metri entro cui chi lo marca conta; petto: unità del corpo che la mano di sopra tiene sempre davanti al
// proprio petto.
export const FIANCO_VISTA=Object.freeze({ entra:.45, esce:.5, presto:.34, piega:1.08, perno:.35, su:.06, testa:.95, calcio:.9, rema:.03, schizzo:.55, sale:.17,
  largo:.54, sposta:.36, scansa:6, vede:2.2, petto:.14 });
const morbida=k=>k*k*(3-2*k);
// direzioni delle gambe nel sistema del giocatore (x avanti, y su, z a destra), per lato = +1 (scivola verso la sua destra); a sinistra allo specchio
const COSCIA_SOPRA=[.16,-.26,.95], GAMBA_SOPRA=[.10,-.22,.97], COSCIA_SOTTO=[.30,-.70,.62], RACCOLTA=[-.80,-.25,-.45], CALCIO=[-.08,-.80,.52];

/** Quanto il corpo disegnato è disteso di fianco (0-1). */
export const pesoSulFianco=p=>p.fiancoV?.k||0;
/**
 * Quanto è salito alla presa del tiro al volo chi si sta alzando dal fianco (pose.js, attesa al volo): «anticipo» è quello che chiede la distanza della
 * palla; nei primi FIANCO_VISTA.sale secondi di volo ne prende una parte che va da niente a tutto, partendo e arrivando piano (a velocità costante testa e
 * bacino cambiavano velocità di 2 m/s nel fotogramma in cui partiva il passaggio). Per tutti gli altri resta com'è.
 */
export function saleDalFianco(p,anticipo,dt){
  const V=p.fiancoV; if(!V) return anticipo;
  V.sale=Math.min(1,V.sale+dt/FIANCO_VISTA.sale);
  return anticipo*morbida(V.sale);
}

/**
 * Le giunture del disegno con il corpo sul fianco. Restituisce J così com'è quando non scivola; se no una copia sua (mai J: può essere la posa del gioco).
 * Mette in T.fianco quello che serve a corpo.js per le gambe e gira T.testaGiro verso la palla. daCapo: corpo nuovo o partita che ricomincia.
 */
export function fiancoVista(p,J,T,dt,daCapo){
  const F=FIANCO_VISTA, s=scivoloDi(p), disteso=suFianco(p); let V=p.fiancoV;
  if(daCapo||p.isGK){ p.fiancoV=null; return J; }
  if(!V){ if(!disteso) return J; V=p.fiancoV={ w:0, k:0, lato:s.lato, fase:0, schizzo:false, sale:0, def:s.def, scansa:[0,0,0], libera:0, O:{}, cosciaD:[0,0,0], cosciaS:[0,0,0], gambaD:[0,0,0], gambaS:[0,0,0] }; }
  const arriva=ball.state==='flight'&&ball.kind==='pass'&&ball.target===p;
  V.w=clamp(V.w+(disteso?dt/F.entra:-dt/(arriva?F.presto:F.esce)),0,1);
  if(!arriva&&ball.holder!==p) V.sale=0;      // dopo la presa resta quello che è salito: se la palla arriva mentre si sta ancora rialzando non ricade
  if(V.w<=0&&!disteso&&!arriva){ p.fiancoV=null; return J; }      // con la palla in volo resta fino alla presa (saleDalFianco)
  const k=V.k=morbida(V.w), lato=V.lato, O=V.O;
  // con la palla in volo verso di lui (e dopo la presa) le braccia lasciano la posa del fianco prima del busto, in «sale» secondi: servito mentre era
  // ancora disteso la mano restava tirata sotto il mento, arrivava alla presa a 35-65 cm dalla palla e ci passava davanti al viso
  V.libera=clamp(V.libera+(arriva||ball.holder===p?dt:-dt)/F.sale,0,1);
  const kb=k*(1-morbida(V.libera));
  V.fase+=dt*2*Math.PI/F.calcio;
  // comincia ad alzarsi: l'avambraccio spazza l'acqua (una volta sola)
  if(!disteso&&!V.schizzo&&V.w>.5){ V.schizzo=true; evento('elevazione',p.x,0,p.z,F.schizzo); }
  // il busto si corica attorno a un punto fra petto e bacino: di là il petto e la testa, di qua le anche
  const a=-lato*F.piega*k, ca=Math.cos(a), sa=Math.sin(a), py=J.chest[1]+(J.hip[1]-J.chest[1])*F.perno, pz=J.chest[2]+(J.hip[2]-J.chest[2])*F.perno;
  for(const key of JK){ const q=J[key], v=O[key]||(O[key]=[0,0,0]), dy=q[1]-py, dz=q[2]-pz; v[0]=q[0]; v[1]=py+dy*ca-dz*sa+F.su*k; v[2]=pz+dy*sa+dz*ca; }
  // la testa resta dritta sopra il collo, fuori dall'acqua
  { const h=O.head, c=O.chest; h[0]+=(c[0]+.03-h[0])*k; h[1]+=(c[1]+.21-h[1])*k; h[2]+=(c[2]-lato*.03-h[2])*k; }
  // braccia: quella di sotto distesa sotto l'acqua dalla parte da cui viene, che rema; quella di sopra raccolta davanti al petto, la mano sotto il mento.
  // Il gomito sta sempre sotto la linea spalla-mano
  const rema=Math.sin(V.fase*.75)*F.rema;
  for(const l of [1,-1]){
    const sopra=l===lato, suff=l>0?'R':'L', S=O['s'+suff], e0=O['e'+suff], h0=O['h'+suff];
    const meta=sopra?[O.chest[0]+.30+rema*.8,-.10,O.chest[2]+lato*(.12+rema*1.5)]:[S[0]+.10+rema,-.11,S[2]-lato*.50], guida=sopra?[-.1,-.6,lato*.8]:[-.2,-1,0];
    const H=[h0[0]+(meta[0]-h0[0])*kb,h0[1]+(meta[1]-h0[1])*kb,h0[2]+(meta[2]-h0[2])*kb];
    if(sopra) scansaMarcatore(p,V,H,O.chest[0]+F.petto,Math.min(1,k*4),dt);
    // la guida del gomito passa da dov'era a dove serve; nei primi istanti il gomito è ancora quello di prima, senza scatti
    const mx=(S[0]+h0[0])/2, my=(S[1]+h0[1])/2, mz=(S[2]+h0[2])/2, g=[e0[0]-mx+(guida[0]-(e0[0]-mx))*kb,e0[1]-my+(guida[1]-(e0[1]-my))*kb,e0[2]-mz+(guida[2]-(e0[2]-mz))*kb];
    const [E,M]=ik(S,H,L1,L2,g), u=Math.min(1,k*4);
    for(let i=0;i<3;i++){ e0[i]+=(E[i]-e0[i])*u; h0[i]+=(M[i]-h0[i])*u; }
  }
  // la testa guarda la palla (o chi ce l'ha)
  { const b=ball.holder&&ball.holder!==p?ball.holder:ball, dx=b.x-p.x, dz=b.z-p.z, verso=clamp(-Math.atan2(-dx*p.fz+dz*p.fx,dx*p.fx+dz*p.fz),-F.testa,F.testa);
    T.testaGiro=(T.testaGiro||0)*(1-k)+verso*k; }
  gambaSulFianco(V,1,false,V.cosciaD); gambaSulFianco(V,1,true,V.gambaD); gambaSulFianco(V,-1,false,V.cosciaS); gambaSulFianco(V,-1,true,V.gambaS);
  T.fianco=V;
  return O;
}
// ---------- la mano di sopra e chi lo marca ----------
const _a=[0,0,0], _b=[0,0,0], _c=[0,0,0], _d=[0,0,0], _n=[0,0,0];
// dov'era un osso all'ultimo disegno, nel sistema di chi scivola (unità del corpo: x avanti, y su, z a destra)
function nelCorpo(g,osso,out){
  const e=osso.matrixWorld.elements, dx=(e[12]-g.position.x)/VIS, dz=(e[14]-g.position.z)/VIS, c=Math.cos(g.rotation.y), s=Math.sin(g.rotation.y);
  out[0]=dx*c-dz*s; out[1]=e[13]/VIS; out[2]=dx*s+dz*c; return out;
}
// quanto manca perché H sia a «largo» dal tratto A-B; se manca più di «manca» scrive in _n da che parte allontanarsi
function mancaDalTratto(H,A,B,largo,manca){
  const x=B[0]-A[0], y=B[1]-A[1], z=B[2]-A[2], t=clamp(((H[0]-A[0])*x+(H[1]-A[1])*y+(H[2]-A[2])*z)/(x*x+y*y+z*z||1),0,1);
  const dx=H[0]-A[0]-x*t, dy=H[1]-A[1]-y*t, dz=H[2]-A[2]-z*t, d=Math.hypot(dx,dy,dz);
  if(largo-d<=manca) return manca;
  _n[0]=dx/(d||1); _n[1]=dy/(d||1); _n[2]=dz/(d||1); return largo-d;
}
/**
 * La mano del braccio di sopra (H, la meta prima di piegare il braccio) e chi lo marca: mentre si distende la mano passava sopra il braccio teso del
 * marcatore e le due mani si toccavano (0-1 cm fra le superfici, a volte dentro). Si leggono le sue ossa dove erano all'ultimo disegno: se la mano
 * sarebbe a meno di «largo» da un suo braccio o dal suo busto si sposta dalla parte opposta di quanto manca (al massimo «sposta»), mai verso l'alto
 * (resta sotto il mento); davanti al proprio petto si ferma a «petto» (se non era già più indietro) e il resto lo fa scendendo. Lo spostamento cambia
 * piano, al massimo «scansa» al secondo: le braccia di chi marca remano svelte e la mano non deve saltare con loro. Solo la mano disegnata: il gioco
 * non ne sa niente.
 */
function scansaMarcatore(p,V,H,petto,peso,dt){
  const F=FIANCO_VISTA, q=V.def, Oq=q&&q!==p&&!q.excluded&&q.mesh?.corpo?.ossa, g=p.mesh?.g, v=V.scansa; let manca=0;
  if(Oq&&g&&Math.hypot(q.x-p.x,q.z-p.z)<F.vede){
    for(const l of ['D','S']){
      const br=Oq['brac'+l], av=Oq['avam'+l], ma=Oq['mano'+l]; if(!br||!av||!ma) continue;
      nelCorpo(g,br,_a); nelCorpo(g,av,_b); nelCorpo(g,ma,_c); for(let i=0;i<3;i++) _d[i]=_c[i]+(_c[i]-_b[i])*.8;      // la mano continua l'avambraccio
      manca=mancaDalTratto(H,_a,_b,F.largo,manca); manca=mancaDalTratto(H,_b,_c,F.largo,manca); manca=mancaDalTratto(H,_c,_d,F.largo,manca);
    }
    if(Oq.bacino&&Oq.collo) manca=mancaDalTratto(H,nelCorpo(g,Oq.bacino,_a),nelCorpo(g,Oq.collo,_b),F.largo+.12,manca);      // il busto è più largo di un braccio
  }
  let x=0, y=0, z=0;
  if(manca>0){ const quanto=Math.min(manca,F.sposta); x=_n[0]; y=Math.min(0,_n[1]); z=_n[2]; const n=Math.hypot(x,y,z); if(n<.3){ x=-quanto; y=0; z=0; } else { x*=quanto/n; y*=quanto/n; z*=quanto/n; } }
  // verso lo spostamento che serve, piano: un passo morbido e mai più lungo di «scansa» al secondo
  const kk=1-Math.exp(-dt*20), sx=(x-v[0])*kk, sy=(y-v[1])*kk, sz=(z-v[2])*kk, m=Math.min(1,F.scansa*dt/(Math.hypot(sx,sy,sz)||1));
  v[0]+=sx*m; v[1]+=sy*m; v[2]+=sz*m;
  const x0=H[0]; H[0]+=v[0]*peso; H[1]+=v[1]*peso; H[2]+=v[2]*peso;
  if(H[0]<petto){ const tolto=Math.min(x0,petto)-H[0]; H[0]+=tolto; H[1]-=tolto*.7; }      // quello che non può arretrare lo fa scendendo
}
/**
 * Direzione della coscia (sotto=false) o della gamba sotto il ginocchio (sotto=true) per la gamba «lato» (+1 destra) di chi scivola, nel sistema del
 * giocatore, scritta in «out» (la usa corpo.js). La gamba dalla parte in cui va è lunga, con una piccola forbice; l'altra è piegata sotto il corpo e calcia: il ginocchio resta sempre piegato
 * fra 30° e 110°, la gamba va indietro e poi in giù.
 */
function gambaSulFianco(V,lato,sotto,out){
  const sopra=lato===V.lato; let x,y,z;
  if(sopra){ const c=(1+Math.cos(V.fase))/2, d=sotto?GAMBA_SOPRA:COSCIA_SOPRA; x=d[0]-(sotto?.12*c:0); y=d[1]-(sotto?.16*c:.04*c); z=d[2]; }      // mentre l'altra si raccoglie questa si piega un poco
  else if(!sotto){ x=COSCIA_SOTTO[0]; y=COSCIA_SOTTO[1]; z=COSCIA_SOTTO[2]; }
  else { const u=morbida((1-Math.cos(V.fase))/2); x=RACCOLTA[0]+(CALCIO[0]-RACCOLTA[0])*u; y=RACCOLTA[1]+(CALCIO[1]-RACCOLTA[1])*u; z=RACCOLTA[2]+(CALCIO[2]-RACCOLTA[2])*u; }
  const n=Math.hypot(x,y,z)||1; out[0]=x/n; out[1]=y/n; out[2]=z*V.lato/n;
}
