// Schermata «Comandi» (v1.13). Ale: «le descrizioni sono essenziali e nel caso ci sono degli overlay se vuoi dare maggiori
// dettagli»: una riga per comando, nelle schede Telefono, Tastiera e Controller; il resto in un riquadro che si apre con «i».
import { comandoInUso } from './comando-in-uso.js';
const $=id=>document.getElementById(id);
const DETTAGLI={
  tiro:{ titolo:'Tiro', righe:{
    touch:['Per passare durante una finta, mira con la levetta e fai scivolare il pollice da TIRO a PASSA. Sollevalo su PASSA.','Anello oro e PRONTO: potenza piena.','Tocca TIRO mentre arriva il passaggio: tiro al volo.',
      'Rigore: tieni il dito sull’acqua, l’anello si riempie; poi lancialo verso l’angolo, svelto e dritto. Se ti fermi a metà è controfallo.',
      'In porta sul rigore: guarda spalle, gomito e mano di chi tira e lancia il dito verso l’angolo. Un tocco: resti al centro.'],
    tastiera:['Anello oro e PRONTO: potenza piena.','K mentre arriva il passaggio: tiro al volo.',
      'Rigore: tieni Spazio o K e rilascia su PRONTO con la freccia verso l’angolo. Su e di lato insieme: angolo alto.',
      'In porta sul rigore: guarda il braccio di chi tira, poi freccia verso l’angolo e Spazio o K.'],
    pad:['Anello oro e PRONTO: potenza piena.','X mentre arriva il passaggio: tiro al volo.',
      'Rigore: levetta destra indietro per caricare, poi spingila verso l’angolo. Oppure tieni X e rilascia con la levetta sinistra verso l’angolo.',
      'In porta sul rigore: guarda il braccio di chi tira e spingi la levetta destra verso l’angolo.'],
    tutti:['Vicino alla porta il tiro lo sceglie il giocatore: lo leggi sotto TIRO.',
      'Mira sul lato che il portiere sta lasciando. Se abbocca alla finta alza le braccia: da vicino puoi tirare sotto il braccio.',
      'Per spezzare il ritmo, rilascia il tasto del tiro mentre il braccio rientra dalla finta.',
      'Tiro libero dentro i 6 m: passa. Fuori puoi tirare subito, senza fermarti.',
      'In porta sul rigore: tuffo troppo presto e ricadi, troppo tardi e non arrivi; se indovini l’angolo pari a due mani.'] } },
  // v1.17 (spunto C di Ale): attacco e difesa si scelgono solo nella scheda Tattica; in campo restano gli schemi da chiamare
  schemi:{ titolo:'Schemi', righe:{
    // v1.65: otto schemi in parità, tre alla volta a rotazione tra quelli possibili in quel momento
    touch:['In attacco compaiono tre schemi alla volta, a rotazione. Bordo oro: è il momento giusto.','Se il centroboa ti passa davanti compare il tasto della difesa di emergenza.','ATT o DIF in alto apre la scheda Tattica.'],
    tastiera:['Attacco: Q W E i tre schemi mostrati, nell’ordine · 4 o R il blocco.','Difesa: Q prende la difesa di emergenza quando compare.','Uomo in più: Q W E i tuoi schemi, 4 la base.','Sul telefono schemi e cambi si possono anche toccare: restano sullo schermo.'],
    pad:['Attacco: ↑ → ↓ i tre schemi mostrati, nell’ordine · ← il blocco.','Difesa: ↑ prende la difesa di emergenza quando compare.','Uomo in più: ↑ → ↓ i tuoi schemi, ← la base.','Sul telefono schemi e cambi si possono anche toccare: restano sullo schermo.'],
    tutti:['Quando un compagno si libera ha un anello oro: premi PASSA senza toccare la levetta. Se ripeti sempre lo stesso schema la difesa lo legge.','Attacco, difesa e difesa di emergenza (zona a M o rientro) si scelgono nella scheda Tattica: prima della gara, in pausa, tra i tempi e nel time-out.'] } }
};
let modoAttuale=null;
function scegliModo(m){
  modoAttuale=m;
  const v=$('vComandi'); v.dataset.modo=m;
  for(const b of v.querySelectorAll('.cm-modi [data-modo]')){ const on=b.dataset.modo===m; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); }
}
function apriDettagli(chiave){
  const d=DETTAGLI[chiave]; if(!d) return;
  $('cmDettTitolo').textContent=d.titolo;
  const ul=$('cmDettTesto'); ul.replaceChildren();
  for(const r of [...(d.righe[modoAttuale]||[]),...d.righe.tutti]){ const li=document.createElement('li'); li.textContent=r; ul.append(li); }
  $('cmDett').hidden=false; $('cmDettChiudi').focus({preventScroll:true});
}
export function chiudiDettagliComandi(){ const el=$('cmDett'); if(el) el.hidden=true; }
// all'apertura la scheda giusta: il controller se è collegato, il telefono se lo schermo è touch, altrimenti la tastiera
export function apriComandi(){
  let pad=false; try{ pad=[...(navigator.getGamepads?navigator.getGamepads():[])].some(g=>g&&g.connected); }catch(e){ pad=false; }
  const uso=comandoInUso();      // v1.70: chi gioca con la tastiera su un tablet trova la sua scheda
  scegliModo(uso!=='dito'?uso:pad?'pad':document.body.classList.contains('touch')?'touch':'tastiera');
  chiudiDettagliComandi();
}
const v=$('vComandi');
if(v){
  for(const b of v.querySelectorAll('.cm-modi [data-modo]')) b.addEventListener('click',()=>scegliModo(b.dataset.modo));
  for(const b of v.querySelectorAll('[data-dett]')) b.addEventListener('click',()=>apriDettagli(b.dataset.dett));
  $('cmDettChiudi').addEventListener('click',chiudiDettagliComandi);
  $('cmDett').addEventListener('click',e=>{ if(e.target===e.currentTarget) chiudiDettagliComandi(); });
  addEventListener('keydown',e=>{ if(e.code==='Escape'&&!$('cmDett').hidden){ e.stopPropagation(); chiudiDettagliComandi(); } },true);
  apriComandi();
}
