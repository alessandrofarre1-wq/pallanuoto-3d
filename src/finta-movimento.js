// Una finta completa: accenno, arresto e ritorno alla stessa posizione di carica.
export const FINTA_MOVIMENTO=Object.freeze({anticipazione:.16,frusta:.18,recupero:.36,braccio:.8,torace:.10,ingresso:.70});
// Quanto tempo serve per muovere e richiamare la leva. Il solo polso e il
// gomito raccolto tornano pronti prima del braccio largo e della finta alta.
const cadenze=Object.freeze({raffica:.70,polsoTeso:.73,mezza:.77,polso:.81,spalla:.85,bomba:.96,dietro:.98});
export function cadenzaFinta(stile,mistaLarga){
  if(stile==='mista')return mistaLarga?1:cadenze.raffica;
  return cadenze[stile]??1;
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function impulsoFinta(a){
  if(a?.kind!=='fake')return 0;
  // v1.11: la finta dietro la testa resta a fine accenno a.ferma secondi prima del ritorno (FINTA_DIETRO in taratura.js)
  const avanti=a.wind+a.frusta, ferma=a.ferma||0;
  return a.t<=avanti?ease(a.t/avanti):1-ease((a.t-avanti-ferma)/Math.max(.05,(a.recupero??FINTA_MOVIMENTO.recupero)-ferma));
}
