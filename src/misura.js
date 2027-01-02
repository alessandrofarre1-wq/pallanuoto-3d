// MISURA DEGLI FPS (v2.93). Ale, 1/1: «Il gioco su iPhone va a 19-24 fps … Priorità assoluta». Tre cose, tutte spente se l'indirizzo non le chiede:
// - TEMPI: i millesimi di secondo che costa un'immagine, divisi fra partita (il gioco), pose (i corpi dei giocatori) e disegno; li mostra il contatore;
// - SENZA: ?senza=pelle,ossa,giunture,mani,palmo spegne uno o più passi del disegno dei corpi aggiunti dopo la v2.84 (?senza=tutto: tutti e cinque;
//   ?senza=corpi: i giocatori non si disegnano; v2.96: ?senza=leggeri tiene sempre il modello completo dei giocatori, ?senza=ombra rimette
//   l'acqua di prima, con le gambe che si vedono, ?senza=schiuma toglie l'acqua mossa attorno ai giocatori; v2.97: ?senza=larga lascia a chi è
//   lontano la pelle attaccata alle ossa e le espressioni del viso, come nella v2.96; v3.00: ?senza=scorciatoie rifà tutti i ricalcoli delle ossa
//   come prima della v3.00, con lo stesso disegno: serve a misurare quanto tempo tolgono e a provare che i numeri sono gli stessi, grafica/ossa-mondo.js);
// - MISURA: ?misura fa partire da sola ITA–HUN giocata dal computer, con il caso e il passo delle prove: la stessa partita, immagine per immagine, a ogni
//   avvio e in ogni versione; il contatore conta il tempo e fissa i numeri a 1, 2 e 5 minuti.
// Serve solo a misurare: senza queste parole nell'indirizzo il gioco non cambia. Questo file non importa niente: lo leggono anche le prove senza browser.
const cerca=new URLSearchParams(globalThis.location?.search||'');
const spenti=new Set((cerca.get('senza')||'').split(',').map(s=>s.trim()).filter(Boolean)), tutto=spenti.has('tutto');
export const PASSI_MISURA=Object.freeze(['pelle','ossa','giunture','mani','palmo']);
// in più ?senza=corpi non disegna i giocatori (le pose si calcolano lo stesso): dice quanto del tempo della scheda grafica va ai corpi e quanto al resto
export const SENZA=Object.freeze({...Object.fromEntries(PASSI_MISURA.map(k=>[k,tutto||spenti.has(k)])),corpi:spenti.has('corpi'),leggeri:spenti.has('leggeri'),ombra:spenti.has('ombra'),schiuma:spenti.has('schiuma'),larga:spenti.has('larga'),scorciatoie:spenti.has('scorciatoie')});
// - CON: ?con=torsione accende una correzione candidata, da misurare sul telefono prima di farla diventare il modo normale: la torsione dei tratti
//   della pelle calcolata una volta per osso invece che per ogni punto (grafica/pelle-atleta.js). Stesso disegno, meno lavoro per la scheda grafica.
const accesi=new Set((cerca.get('con')||'').split(',').map(s=>s.trim()).filter(Boolean));
export const CON=Object.freeze({torsione:accesi.has('torsione')});
// - PROVA (v2.98): ?prova fa partire la stessa partita di ?misura e, a un'immagine fissa, ferma il gioco e misura da sola una variante alla volta
//   del disegno dei giocatori; alla fine mostra una tabella da fotografare (prova-tempi.js). Un solo indirizzo al posto di tanti.
export const PROVA=cerca.has('prova');
// v2.99: dopo la tabella la partita va avanti per questi minuti di gioco, misurata un minuto alla volta (?prova: 5; ?prova=2; ?prova=0: solo la tabella)
export const PROVA_MINUTI=PROVA?(v=>cerca.get('prova')!==''&&Number.isFinite(v)&&v>=0?Math.min(v,10):5)(+cerca.get('prova')):0;
export const MISURA=cerca.has('misura')||PROVA;
// somme dall'avvio, in millesimi di secondo; chi le mostra fa la differenza fra due letture
export const TEMPI={ partita:0, pose:0, disegno:0 };
// l'orologio vero: le prove che fermano performance.now lasciano quello vero in window.__vero
export const adesso=()=>globalThis.window?.__vero?.()??performance.now();
// secondi veri a cui il contatore fissa una riga, e secondi prima su cui fa la media
export const SEGNI_MISURA=Object.freeze([60,120,300]), FINESTRA_MISURA=20;
