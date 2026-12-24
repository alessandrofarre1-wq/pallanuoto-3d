// SCHEMI A TAPPE (v1.65): chi si muove nuota da un punto all'altro e si libera perché incrocia un compagno, fa da blocco o cambia
// direzione. Fino alla v1.64 chi tagliava andava dritto verso la porta e il suo marcatore, sempre fra lui e la porta (v1.61), restava a
// 80 cm: tolta l'uscita del centro nessuno schema liberava un uomo. Qui solo la geometria (TAPPE_SCHEMI in taratura.js): nessun
// difensore rallentato, nessuna probabilità di gol. Punti in metri dalla porta e di lato; il lato positivo è quello dello schema.
import { LETTURA_DIFESA as D, ORDINE, TAPPE_SCHEMI as S } from './taratura.js';
import { goalX } from './stato.js';

const SPECCHIO=[0,1,3,2,5,4,6];
// Due compagni si incontrano in `dove` e passano spalla a spalla: `dentro` dalla parte della porta. I loro marcatori si intralciano.
function incrocio(v,side,{dentro,fuori,dove,spalla,metaDentro,metaFuori,attesaDentro=0,attesaFuori=0}){
  const chi=i=>v.occupante(side>0?i:SPECCHIO[i]),e=chi(dentro),b=chi(fuori);
  if(!v.disponibile(e)||!v.disponibile(b))return null;
  const m=v.punto(dove[0],side*dove[1]),dx=e.x-b.x,dz=e.z-b.z,l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,s=(Math.sign((v.gx-m.x)*nx-m.z*nz)||1)*spalla;
  const mossa=(p,k,meta,attesa)=>({p,punti:[{x:p.x,z:p.z,fino:attesa,r:0},{x:m.x+nx*k*s,z:m.z+nz*k*s,fino:S.tappa,r:S.arrivo},v.punto(meta[0],side*meta[1])]});
  return {e,b,mosse:[mossa(e,1,metaDentro,attesaDentro),mossa(b,-1,metaFuori,attesaFuori)]};
}
const sbocchi=(...l)=>l.map(([p,k])=>({p,k}));      // si servono dopo la tappa k, nell'ordine
const esito=(side,entrante,r,liberi,altro={})=>({side,entrante,mosse:r,sbocchi:liberi,...altro});

// a e b si scambiano il lato davanti alla porta: a passa più in alto, b più in basso.
function scambio(v,side,a,b,{sopra,sotto,profondita,lato,arrivo,oltre=0}){
  const gira=(p,d,z,da=0)=>({p,punti:[{...v.punto(d,da),fino:S.tappa,r:arrivo},v.punto(profondita,z)]});
  return esito(side,a,[gira(a,sopra,-side*lato,-side*oltre),gira(b,sotto,side*lato)],sbocchi([a,1],[b,1]));
}
const SCHEMI={
  // Dopo l'appoggio la Pos. 3 taglia verso l'ala lontana dalla palla; l'altra ala le incrocia davanti e sale al centro.
  A:v=>taglio(v,-1),
  B:v=>taglio(v,1),
  // Dopo l'appoggio la Pos. 2 attraversa l'area e si scambia con l'ala lontana, che sbuca dalla sua parte.
  C(v){
    const e=v.occupante(4),a=v.occupante(3);
    return v.disponibile(e)&&v.disponibile(a)?scambio(v,1,e,a,S.palo):null;
  },
  // Ala ed esterno lontani dalla palla si incrociano: l'ala entra al centro, l'esterno scende al suo posto.
  I(v){ const r=incrocio(v,v.debole,S.incrocio);return r&&esito(v.debole,r.e,r.mosse,sbocchi([r.e,2],[r.b,2])); },
  // Il centroboa esce verso l'ala lontana dalla palla; l'ala gli passa sotto ed entra al centro.
  U(v){
    const s=v.debole,c=v.occupante(1),a=v.occupante(s>0?2:3),U=S.uscita;
    if(!v.disponibile(c)||!v.disponibile(a)||!v.alCentro(c)||!v.alaLarga(a))return null;
    return esito(s,a,[{p:a,punti:[passaggio(v,s,U.sotto),v.punto(U.centro[0],s*U.centro[1])]},
      {p:c,punti:[passaggio(v,s,U.sopra),v.punto(U.fuori[0],s*U.fuori[1])]}],sbocchi([a,1]),{uscente:c});
  },
  // Le due ali si scambiano il lato davanti alla porta, una più alta e una più bassa.
  T(v){
    const s=v.debole,a=v.occupante(s>0?2:3),b=v.occupante(s>0?3:2);
    return v.disponibile(a)&&v.disponibile(b)&&v.alaLarga(a)&&v.alaLarga(b)?scambio(v,s,a,b,S.ali):null;
  },
  // Giostra dei tre davanti: l'ala della palla entra al centro, il centroboa scivola al palo lontano, l'altra ala sale.
  G(v){
    const s=-v.debole,c=v.occupante(1),a=v.occupante(s>0?2:3),b=v.occupante(s>0?3:2),G=S.giostra;
    if(![c,a,b].every(v.disponibile)||!v.alCentro(c)||!v.alaLarga(a)||!v.alaLarga(b))return null;
    return esito(s,a,[{p:a,punti:[passaggio(v,s,G.entra),v.punto(G.centro[0],s*G.centro[1])]},
      {p:c,punti:[passaggio(v,s,G.scivola),v.punto(G.palo[0],s*G.palo[1])]},{p:b,punti:[v.punto(G.sale[0],s*G.sale[1])]}],sbocchi([a,1],[c,1]));
  },
  // Taglia e torna: l'esterno finge il taglio, si ferma e torna fuori a ricevere per il tiro.
  V(v){
    const V=S.torna;let p=null,migliore=Infinity;
    for(const i of [4,5,6]){
      const q=v.occupante(i);if(!v.disponibile(q)||v.profondita(q)>V.entro)continue;
      const d=Math.hypot(q.x-v.h.x,q.z-v.h.z);if(d<V.vicino||d>V.lontano)continue;
      const costo=Math.abs(d-V.ideale)-((q.s?.pre??70)+(q.s?.pot??70))/100;if(costo<migliore){migliore=costo;p=q;}
    }
    if(!p)return null;
    const z=v.lato(p),s=Math.sign(z)||1;
    return esito(s,p,[{p,punti:[{...v.punto(V.dentro,z),fino:V.finta,r:.45},v.punto(V.fuori,z-s*V.stringe)]}],sbocchi([p,1]));
  },
};
// v1.83 (lettura-difesa.js; LETTURA_DIFESA in taratura.js). Chi entra passa fuori dalla spalla del suo marcatore e arriva davanti alla porta
// dalla sua parte; il 3 scivola verso il posto che ha lasciato e si porta dietro il suo marcatore.
function entraEsce(v,F){
  const i=v.entra,e=i&&v.occupante(i);if(!e||!v.disponibile(e))return null;
  const s=i===4?1:-1,tre=v.occupante(6);
  const mosse=[{p:e,punti:[{...v.punto(F.spalla[0],s*F.spalla[1]),fino:S.tappa,r:S.arrivo},v.punto(F.porta[0],s*F.porta[1])]}];
  if(v.disponibile(tre))mosse.push({p:tre,punti:[{x:tre.x,z:tre.z,fino:F.attesa,r:0},v.punto(F.tre[0],s*F.tre[1])]});
  return {s,e,tre,mosse};
}
// Contro la M: doppio centroboa. Chi entra resta davanti alla porta, il centroboa gli fa posto, il 3 prende il suo posto.
SCHEMI.W=v=>{
  const r=entraEsce(v,D.doppio),c=v.occupante(1);if(!r||!v.disponibile(c)||!v.alCentro(c))return null;
  return esito(r.s,r.e,[...r.mosse,{p:c,punti:[v.punto(D.doppio.centro[0],r.s*D.doppio.centro[1])]}],sbocchi([r.e,1]),{durata:0,doppio:true});
};
function taglio(v,side){
  const r=incrocio(v,side,S.taglio);return r&&esito(side,r.e,r.mosse,sbocchi([r.e,2],[r.b,2]));
}
const passaggio=(v,s,[d,z])=>({...v.punto(d,s*z),fino:S.tappa,r:S.arrivo});
// v = vista dello schema (entrate.js): chi ha la palla, occupanti dei posti, lato debole. null se manca qualcuno al suo posto.
export const mosseSchema=(tipo,v)=>SCHEMI[tipo]?.(v)??null;
// Punto verso cui nuota adesso l'atleta della mossa m. Passa alla tappa dopo quando ci è arrivato o dopo `fino` secondi.
export function tappaAttuale(m,ora){
  let q=m.punti[m.k];
  if(m.k<m.punti.length-1&&(Math.hypot(q.x-m.p.x,q.z-m.p.z)<q.r||ora-m.da>=q.fino)){m.k++;m.da=ora;q=m.punti[m.k];}
  // v1.77 (Ale: «non riesce a entrare perché non c'è spazio e si crea un'ammucchiata»): davanti alla porta chi non avanza più rinuncia
  const d=Math.hypot(q.x-m.p.x,q.z-m.p.z);
  if(m.misura!==m.k||d<m.minima-ORDINE.avanza){m.misura=m.k;m.minima=d;m.minimaT=ora;}
  if(m.arrivo==null&&ora-m.minimaT>ORDINE.bloccato&&d>S.fermo&&Math.abs(goalX(m.p.team)-m.p.x)<ORDINE.davanti&&Math.abs(m.p.z)<3.6)m.bloccato=true;
  const ultima=m.k===m.punti.length-1;
  if(ultima&&m.arrivo==null&&Math.hypot(q.x-m.p.x,q.z-m.p.z)<S.fermo)m.arrivo=ora;
  return {x:q.x,z:q.z,corre:m.arrivo==null&&(q.r>0||ultima)};
}
