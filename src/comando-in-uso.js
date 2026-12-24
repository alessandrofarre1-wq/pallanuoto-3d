// COMANDO IN USO (v1.70). Ale: «capire se si possano togliere i tasti dallo schermo se il programma si rende conto che è collegata la
// tastiera o il controller», e poi: «non devono sparire tutti i tasti. La selezione dello schema di uomo in più o a uomini pari o il
// cambio volante devono rimanere». Il browser non dice che una tastiera è collegata, e mostra un controller solo dopo il primo tasto:
// conta quindi l'ultimo comando usato davvero. Con tastiera o controller spariscono soltanto la levetta e i tasti dell'azione (stile.css,
// body.senza-tasti); schemi, uomo in più, emergenza sulla boa, cambi, tattica, time-out e pausa restano toccabili con il dito, e un tocco
// lì non fa tornare gli altri. Li fa tornare un tocco sull'acqua, oppure il controller che si scollega.
let modo='dito';
export const comandoInUso=()=>modo;
export const senzaTasti=()=>modo!=='dito';
// true se il comando è cambiato
export function usaComando(nuovo){
  if(nuovo===modo)return false;
  modo=nuovo;
  const c=document.body.classList;
  c.toggle('senza-tasti',modo!=='dito');c.toggle('usa-pad',modo==='pad');c.toggle('usa-tastiera',modo==='tastiera');
  return true;
}
// I tasti del gioco: un tasto qualsiasi (volume, tasti multimediali, scorciatoie del sistema) non nasconde niente.
const TASTI=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyK','KeyD','KeyL','KeyS','KeyC','KeyF','KeyQ','KeyW','KeyE','KeyR','KeyT','KeyB','KeyP',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Escape']);
export const tastoDelGioco=e=>TASTI.has(e.code)&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
// Una levetta un po' storta a riposo non è un comando: serve metà corsa, oppure un tasto premuto.
export const padMosso=gp=>gp.buttons.some(b=>b?.pressed)||Math.hypot(gp.axes[0]||0,gp.axes[1]||0)>.5||gp.mapping==='standard'&&Math.hypot(gp.axes[2]||0,gp.axes[3]||0)>.5;
