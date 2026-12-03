// Canale puramente osservativo. Nessun timer, caso, dipendenza dal mondo o
// accumulo di eventi quando la funzionalità è disattivata.
const listeners=new Set();
export const haOsservatori=()=>listeners.size>0;
export function ascoltaSegnali(listener){
  if(typeof listener!=='function') throw new TypeError('Osservatore non valido');
  listeners.add(listener);
  return ()=>listeners.delete(listener);
}
export function emettiSegnale(type,payload){
  for(const listener of listeners){
    try{ listener(type,payload); }catch(e){ /* Un osservatore non può fermare la partita. */ }
  }
}
