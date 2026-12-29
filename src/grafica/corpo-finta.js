// IL CORPO DURANTE LE FINTE (v2.57). Nel gioco la spinta che alza il corpo e lo porta avanti dura quanto l'accenno: al culmine finisce in un fotogramma, e il
// corpo ricadeva di 18-22 cm (e il petto tornava indietro di 13) per risalire con la finta dopo. Chi finta si tiene su con la bicicletta: il disegno resta alto per
// tutta la serie, cala piano fra un accenno e l'altro e torna alla posa del gioco solo quando la serie è finita. Solo disegno: p.J e p.ballW non cambiano.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// cala: unità del corpo al secondo che perde fra una finta e l'altra (calaTiro: tenendo TIRO, dove il gioco lo tiene già su fra una e l'altra);
// segue, avanti, posa: rapidità (1/s) delle molle senza rimbalzo che seguono altezza e spinta in avanti nella serie e spengono lo scarto dopo;
// respira: quanto il corpo sta più basso fra un accenno e l'altro anche dove il disegno è già al limite del bacino (limiteBacinoTiro): sale con l'accenno, scende
// piano dopo; fine: sotto questo scarto il corpo è di nuovo quello del gioco
export const CORPO_FINTA=Object.freeze({cala:.16,calaTiro:.4,segue:17,avanti:24,posa:7,respira:.045,fine:.002});
const memorie=new WeakMap(), PASSO=.009;
// molla senza rimbalzo di a.p verso «meta»
function molla(a,meta,w,D){
  const n=Math.max(1,Math.ceil(D/PASSO)), h=D/n;
  for(let i=0;i<n;i++){ a.v+=(w*w*(meta-a.p)-2*w*a.v)*h; a.p+=a.v*h; }
}
const nuova=(p,x,y)=>({numero:p.num,scheda:p.scheda,libera:false,tiene:y,x:{p:x,v:0,prima:x,va:0},y:{p:y,v:0,prima:y,va:0},r:{p:0,v:0}});
// Di quanto spostare in avanti il busto (x) e in alto tutto il corpo (y) disegnati rispetto a quelli del gioco, e di quanto abbassare il limite del bacino (r),
// in unità del corpo; null se è già quello del gioco.
// x: petto nel gioco, y: bacino nel gioco; finta: si sta fintando; carica: chi gioca sta tenendo TIRO (la serie, una volta cominciata, va avanti);
// accenno: a che punto è la finta, da 0 (carica) a 1 (culmine)
export function corpoFinta(p,x,y,{finta,carica=false,accenno=0,dt,reset=false}){
  let s=memorie.get(p);
  if(s&&(reset||s.numero!==p.num||s.scheda!==p.scheda)){ memorie.delete(p); s=null; }
  if(!s){ if(!finta||reset) return null; memorie.set(p,s=nuova(p,x,y)); }
  const serie=finta||carica;
  const K=CORPO_FINTA, D=clamp(dt,0,.05), assi=[[s.x,x],[s.y,y]];
  // Nella serie p è la posizione del corpo, dopo è lo scarto dal gioco: così il corpo segue da subito il gesto dopo (tiro, passaggio, nuoto). Fra due finte
  // può passare qualche istante senza gesto: si riparte dall'altezza in cui è il corpo, non da quella del gioco.
  if(s.libera===serie){ const verso=serie?1:-1;
    for(const [a] of assi){ a.p+=verso*a.prima; a.v+=verso*a.va; }
    s.libera=!serie; if(serie) s.tiene=s.y.p; }
  if(serie){
    s.tiene=Math.max(y,s.tiene-(carica?K.calaTiro:K.cala)*D);
    molla(s.x,x,K.avanti,D); molla(s.y,s.tiene,K.segue,D); molla(s.r,-K.respira*(1-accenno),K.segue,D);
  }else for(const a of [s.x,s.y,s.r]) molla(a,0,K.posa,D);
  for(const [a,q] of assi){ if(D>0) a.va=(q-a.prima)/D; a.prima=q; }      // dov'era il gioco e quanto correva
  if(serie) return {x:s.x.p-x,y:s.y.p-y,r:s.r.p};
  if([s.x,s.y,s.r].every(a=>Math.abs(a.p)<K.fine&&Math.abs(a.v)<K.fine*8)){ memorie.delete(p); return null; }
  return {x:s.x.p,y:s.y.p,r:s.r.p};
}
