// ================= RITMO DELLA PARTITA E DEI GESTI =================
// Modulo senza browser: lo leggono anche taratura.js, la grafica e le prove in Node. Per cambiare la velocità della partita basta SPEED:
// i gesti di tiro e finta e i tempi del dito (ALZA_TIRA.tenuta, RIGORE_TIRO.fermo in taratura.js) restano gli stessi in secondi veri.
// RITMO UNICO (v1.56, Ale: «il ritmo e la velocità del gioco mi sembrano troppo bassi», compresi tiro e finte): secondi di gioco per
// ogni secondo vero. Nuoto, palla e cronometri corrono tutti insieme, quindi equilibrio, regole e misure in secondi di gioco non
// cambiano. Dalla v0.38 era 1. Esultanza e replay restano al tempo vero (main.js).
// v1.57 (Ale: «mi sembra che il ritmo sia troppo frenetico»): 1,3 → 1,1. Misure a 1,0 contro le partite vere: 64 m nuotati al minuto a
// testa (circa 54), scatto massimo 2,9 m/s (50 m in 17 s; record del mondo circa 21), azione in parità 14 s (circa 21).
export const SPEED=1.1;
// GESTI RAPIDI (v1.57, Ale: tiro e finte «ancora troppo lenti» a 1,0, giusti a 1,3): i gesti di tiro, le finte e la carica di TIRO vanno
// a RITMO_GESTI secondi di gesto per secondo vero qualunque sia il ritmo della partita. GESTO = secondi di gesto per secondo di gioco
// (tiri.js, act.passo). La forma del gesto e la velocità della palla non cambiano; il passaggio resta al ritmo della partita.
export const RITMO_GESTI=1.3, GESTO=RITMO_GESTI/SPEED;
// orologio del gesto di un giocatore: tiro o finta in corso (act.passo), carica di TIRO, altrimenti quello della partita. Lo usa il disegno (pose.js)
export const passoGesto=p=>p.act?.passo||(p.charging?GESTO:1);
