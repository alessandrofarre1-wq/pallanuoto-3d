// IL VOTO DELLA PARTITA (v1.44 per la carriera, v1.67 per tutti): un solo conto per le pagelle di fine partita (pagelle.js) e per l'atleta
// della carriera (carriera.js). Solo numeri: nessuna lettura della partita.
// Da 4 a 10, a mezzi punti. Stime per il gioco, provate su partite intere del computer (strumenti/sonda-pagelle.mjs).
// I pesi valgono per i tempi da 3 minuti (quelli iniziali). In una partita più lunga si fa di più, quindi ogni cosa pesa un po' meno, e
// di più in una più corta: peso × (durata / tempo)^passo. Così un 8 vuol dire la stessa cosa con ogni durata.
export const VOTO=Object.freeze({ base:6, gol:0.7, tiroSbagliato:0.05, assist:0.3, recupero:0.2, muro:0.2, conquistata:0.2, persa:0.1,
  falloAttacco:0.15, falloGrave:0.5, vittoria:0.4, sconfitta:0.3, parata:0.25, subito:0.18, durata:180, passo:0.6,
  minuti:2,                  // secondi in acqua che bastano per avere un voto in carriera
  senzaVoto:0.06,            // nelle pagelle: sotto questa parte della gara, senza azioni, «s.v.»
  minimo:4, massimo:10 });

const n=v=>v||0;
/** Voto senza arrotondamento: serve per scegliere il migliore. esito: 1 vittoria, 0 pari, -1 sconfitta. */
export function punteggioPartita(q,esito,ruolo){
  const V=VOTO;
  let v=V.gol*n(q.gol)-V.falloGrave*n(q.falli)+V.assist*n(q.assist)+V.recupero*n(q.recuperi)+V.muro*n(q.muri)
    +V.conquistata*n(q.conquistate)-V.persa*n(q.perse)-V.falloAttacco*n(q.falliAttacco);
  if(ruolo===0) v+=V.parata*n(q.parate)-V.subito*n(q.subiti);
  else v-=V.tiroSbagliato*Math.max(0,n(q.tiri)-n(q.gol));
  return V.base+v*(V.durata/(q.durata||V.durata))**V.passo+(esito>0?V.vittoria:esito<0?-V.sconfitta:0);
}
/** Voto della partita da 4 a 10 (a mezzi punti), null se l'atleta non è entrato in acqua. */
export function votoPartita(q,esito,ruolo){
  if(!q||!(n(q.minuti)>=VOTO.minuti/60||q.gol||q.tiri||q.parate)) return null;
  return Math.max(VOTO.minimo,Math.min(VOTO.massimo,Math.round(punteggioPartita(q,esito,ruolo)*2)/2));
}
export const votoTesto=v=>v==null?'s.v.':String(v).replace('.',',');
