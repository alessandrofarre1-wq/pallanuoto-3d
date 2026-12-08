// Schermata «Comandi» (v1.13). Ale: «le descrizioni sono essenziali e nel caso ci sono degli overlay se vuoi dare maggiori
// dettagli»: una riga per comando, nelle schede Telefono, Tastiera e Controller; il resto in un riquadro che si apre con «i».
const $=id=>document.getElementById(id);
const DETTAGLI={
  tiro:{ titolo:'Tiro', righe:{
    touch:['Anello oro e PRONTO: potenza piena.','Tocca TIRO mentre arriva il passaggio: tiro al volo.'],
    tastiera:['Anello oro e PRONTO: potenza piena.','K mentre arriva il passaggio: tiro al volo.'],
    pad:['Anello oro e PRONTO: potenza piena.','X mentre arriva il passaggio: tiro al volo.'],
    tutti:['Vicino alla porta il tiro lo sceglie il giocatore: lo leggi sotto TIRO.',
      'Tiro libero dentro i 6 m: passa. Fuori puoi tirare subito, senza fermarti.'] } },
  schemi:{ titolo:'Schemi e difese', righe:{
    touch:['Tocca ATT o DIF in alto e scegli.','A, B, C e P compaiono in attacco quando non puoi servire il centroboa: tagli, entrata e blocco.'],
    tastiera:['Attacco: Q Arco · W Entrata · E Incrocio · 4 Palla al boa.','Difesa: Q A uomo · W Zona · E Pressing · 4 Zona a M.'],
    pad:['Attacco: ↑ Arco · → Entrata · ↓ Incrocio · ← Palla al boa.','Difesa: ↑ A uomo · → Zona · ↓ Pressing · ← Zona a M.'],
    tutti:['Con l’uomo in più chiami i tuoi tre schemi.'] } }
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
  scegliModo(pad?'pad':document.body.classList.contains('touch')?'touch':'tastiera');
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
