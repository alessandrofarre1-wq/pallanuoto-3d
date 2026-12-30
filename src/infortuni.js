// INFORTUNI DELLA CARRIERA (v2.66, Ale 29/12: «infortuni (tipologia e recupero)»). Rari e quasi sempre brevi, come nei dati veri.
// Frequenza e durata: ai Mondiali e alle Olimpiadi 2004-2016, 381 infortuni in 8904 presenze, il 25,4% con un'assenza (circa 1 ogni 92
// presenze) e il 2,9% di tre settimane o più, cioè circa 11 su 100 di quelli con uno stop (pubmed.ncbi.nlm.nih.gov/30194222). Qui 2 ogni
// 100 gare, perché ci sono anche gli allenamenti. Parti del corpo: spalla 20,6%, testa e viso 18,8%, mano, polso e avambraccio 11,7%
// (università USA, pubmed.ncbi.nlm.nih.gov/35898203). Le settimane di ogni singolo tipo sono stime per il gioco.
export const INFORTUNI=Object.freeze({
  gara:0.02, eta:Object.freeze({ da:30, anno:0.08 }),      // dopo i 30 anni l'8% in più ogni anno
  ricaduta:0.3,                                            // chi rientra una settimana prima
  tipi:Object.freeze([
    { id:'spalla', nome:'Infiammazione alla spalla', parte:'spalla', peso:21, settimane:[1,2] },
    { id:'dita', nome:'Distorsione alle dita', parte:'mano', peso:15, settimane:[1,2] },
    { id:'taglio', nome:'Taglio al sopracciglio', parte:'testa', peso:9, settimane:[1,1] },
    { id:'trauma', nome:'Trauma cranico', parte:'testa', peso:6, settimane:[1,2] },
    { id:'timpano', nome:'Perforazione del timpano', parte:'testa', peso:5, settimane:[2,2] },
    { id:'costole', nome:'Contusione alle costole', parte:'costole', peso:10, settimane:[1,2] },
    { id:'schiena', nome:'Contrattura alla schiena', parte:'schiena', peso:9, settimane:[1,1] },
    { id:'adduttore', nome:'Stiramento all’adduttore', parte:'anca', peso:10, settimane:[1,2] },
    { id:'ginocchio', nome:'Distorsione al ginocchio', parte:'ginocchio', peso:5, settimane:[2,3] },
    { id:'naso', nome:'Frattura del naso', parte:'testa', peso:3, settimane:[2,3] },
    { id:'mano', nome:'Frattura alla mano', parte:'mano', peso:4, settimane:[4,6] },
    { id:'lesione', nome:'Lesione alla spalla', parte:'spalla', peso:3, settimane:[6,10] },
  ].map(Object.freeze)),
});
const DUE_LATI=new Set(['spalla','mano','ginocchio','anca']);

/** Un caso della carriera, sempre uguale per la stessa gara: ricaricare la pagina non lo cambia. */
export function casoDa(testo){
  let h=2166136261; for(const c of String(testo)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); }
  return ()=>{ h=(h+0x6D2B79F5)|0; let x=Math.imul(h^(h>>>15),h|1); x^=x+Math.imul(x^(x>>>7),x|61); return ((x^(x>>>14))>>>0)/4294967296; };
}
const intero=(caso,[a,b])=>a+Math.floor(caso()*(b-a+1));
export function rischioGara(eta){ const I=INFORTUNI; return I.gara*(1+I.eta.anno*Math.max(0,eta-I.eta.da)); }

/** Dopo una gara: null, oppure l'infortunio con le settimane di stop. prima: l'infortunio da cui si è rientrati in anticipo. */
export function infortunioDopoGara(caso,{ eta, settimana, prima=null }){
  if(prima) return caso()<INFORTUNI.ricaduta?{ ...prima, ricaduta:true, da:settimana, settimane:Math.max(2,prima.settimane), fino:settimana+Math.max(2,prima.settimane) }:null;
  if(caso()>=rischioGara(eta)) return null;
  const T=INFORTUNI.tipi, somma=T.reduce((s,t)=>s+t.peso,0);
  let r=caso()*somma, tipo=T[T.length-1];
  for(const t of T){ r-=t.peso; if(r<0){ tipo=t; break; } }
  const settimane=intero(caso,tipo.settimane), lato=caso()<.5?'D':'S';
  return { tipo:tipo.id, nome:tipo.nome, parte:tipo.parte, lato:DUE_LATI.has(tipo.parte)?lato:null, da:settimana, settimane, fino:settimana+settimane };
}
/** Settimane che mancano al rientro alla settimana della prossima gara (0 = può giocare). */
export const settimaneMancanti=(inf,settimana)=>inf&&settimana<=inf.fino+1e-6?Math.max(1,Math.ceil(inf.fino-settimana+1e-6)):0;
