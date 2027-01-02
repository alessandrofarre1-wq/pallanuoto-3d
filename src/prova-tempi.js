// PROVA DEI TEMPI (v2.98). Ale, 1/1: «Dimmi cosa provare e cosa annotare» e poi «Se vuoi che faccia test dammi il link intero». Finora ogni
// ipotesi era un indirizzo da aprire e una foto da mandare, e il contatore mostra solo le immagini al secondo, che sul telefono vanno a scatti
// (60, 30, 20): un'immagine da 18 millesimi e una da 32 danno tutte e due 30. Con ?prova il telefono fa da solo:
// - parte la partita fissa di ?misura (misura.js) e all'immagine di gioco «immagine» si ferma: la scena è la stessa a ogni avvio e in ogni versione;
// - quella scena ferma viene ridisegnata più volte in ogni variante (sotto), a tutta velocità e aspettando ogni volta che la scheda grafica abbia
//   finito davvero (si legge un puntino dalla tela): il numero è il tempo vero di un'immagine, in millesimi, senza gli scatti dello schermo;
// - le varianti si alternano per «giri» giri, così il telefono che si scalda pesa su tutte allo stesso modo; poi lo stesso alla qualità piena;
// - alla fine resta a schermo una tabella da fotografare.
// v2.99. Ale, 2/1: «all'inizio la partita è a 60 fps e poi già dal cambio campo passa a 30» e «basterebbe aumentare la durata del tuo test
// automatico e te ne renderesti conto da solo». La prova misurava solo i primi 8 secondi e una scena ferma. Adesso, dopo la tabella, la partita
// riparte e va avanti per PROVA_MINUTI minuti di gioco (5; ?prova=2 per due, ?prova=0 solo la tabella): per ogni minuto restano le immagini al
// secondo, il secondo peggiore, la qualità e il livello di grafica a cui il gioco è arrivato da solo, e i millesimi del contatore (partita,
// pose, disegno, resto). Così si vede se e quando il gioco rallenta, e quale parte cresce.
// Serve solo a misurare: senza ?prova questo file non fa niente.
import * as THREE from 'three';
import { PROVA, PROVA_MINUTI, TEMPI, adesso } from './misura.js';
import { varianteProva } from './grafica/dettaglio-giocatori.js';

// immagine: l'immagine di gioco a cui ci si ferma (attacco schierato davanti alla porta, vista TV); scarto: le prime immagini di gioco che non
// contano nella media «inizio»; giri: quante volte si ripete ogni variante; caldo: disegni non contati all'inizio di ogni turno (la prima
// volta la scheda grafica prepara il programma); durata: millesimi di un turno; minimo e massimo: disegni di un turno; ripresa: immagini non
// contate quando la partita riparte dopo la tabella; tratti: in quante colonne al massimo si divide la partita lunga (una per minuto)
export const PROVA_TEMPI=Object.freeze({ immagine:500, scarto:120, giri:3, caldo:2, durata:250, minimo:4, massimo:60, ripresa:30, tratti:6 });
// cosa cambia in ogni variante. intero, lista e materiale sono quelli di dettaglio-giocatori.js e valgono per chi è lontano (nella TV tutti);
// nascosti: i giocatori non si disegnano; livello: il disegno con un altro livello di grafica (acqua, tribune e, con Alta, la pelle di tutti).
// v2.99: «come adesso» è il programma leggero con la lista corta; «come nella v2.98» rimette il programma di tutti e la lista di prima, per
// avere il prima e il dopo nella stessa foto (sul telefono di Ale, 2/1: 12,0 millesimi); «lista della v2.98» dice quanto dei due viene dal
// programma e quanto dalla lista; «tinta unita» è il programma leggero con un colore solo: quello che resta è lavoro sui punti o sul colore
export const VARIANTI_PROVA=Object.freeze([
  { nome:'come adesso' },
  { nome:'come nella v2.98', intero:true, lista:'v298' },
  { nome:'lista della v2.98', lista:'v298' },
  { nome:'tinta unita', materiale:'tinta' },
  { nome:'colore semplice', materiale:'semplice' },
  { nome:'senza giocatori', nascosti:true },
  { nome:'grafica fluida', livello:'fluida' },
  { nome:'grafica alta', livello:'alta' },
]);

let fase=PROVA?'attesa':'spenta', immagini=0, turni=[], k=0, pannello=null, liste={}, materiali={}, esito=null, cose=null;
// la partita nel tempo: tratto è la colonna che si sta riempiendo; contata: l'immagine di prima era di gioco e va nel conto; secondo: la
// finestra di un secondo per trovare il peggiore; prima: i tempi del contatore all'immagine di prima
let tratto=null, contata=false, saltate=0, lungo=0;
const tratti=[], secondo={ ms:0, n:0 }, prima={ partita:0, pose:0, disegno:0 };
const puntino=new Uint8Array(4), virgola=(v,c=1)=>v.toFixed(c).replace('.',',');
export const statoProva=()=>({ fase, turno:k, turni:turni.length, esito });

function mostra(html,inAlto){
  if(!pannello){ pannello=document.createElement('div'); pannello.id='provaTempi'; document.body.appendChild(pannello); }
  pannello.style.cssText='position:fixed;left:50%;z-index:2000;transform:translate(-50%,'+(inAlto?'0':'-50%')+');top:'+(inAlto?'max(8px,env(safe-area-inset-top))':'50%')+
    ';background:rgba(4,16,28,.95);color:#fff;font:12px/1.28 system-ui,-apple-system,sans-serif;padding:7px 12px;border-radius:10px;width:max-content;max-width:96vw;max-height:96vh;overflow:auto;pointer-events:none';
  pannello.innerHTML=html;
}

const apri=nome=>{ tratto={ nome, n:0, ms:0, peggiore:Infinity, partita:0, pose:0, disegno:0, qualita:0, livello:'' }; secondo.ms=secondo.n=0; };
function chiudi(){
  const t=tratto; tratto=null; if(!t) return;
  t.fps=t.ms>0?1000*t.n/t.ms:0; if(!(t.peggiore<Infinity)) t.peggiore=t.fps;
  for(const x of ['partita','pose','disegno']) t[x]=t.n?t[x]/t.n:0;
  t.resto=t.n?Math.max(0,t.ms/t.n-t.partita-t.pose-t.disegno):0; t.qualita=cose.qualita(); t.livello=cose.livelloOra();
  tratti.push(t);
}
// L'immagine di prima è finita adesso: frameMs è quanto è durata, la differenza dei tempi del contatore è il lavoro che ha chiesto.
function conta(frameMs){
  const lavoro={ partita:TEMPI.partita-prima.partita, pose:TEMPI.pose-prima.pose, disegno:TEMPI.disegno-prima.disegno };
  Object.assign(prima,TEMPI);
  if(!contata||!tratto||!(frameMs>0)) return;
  tratto.n++; tratto.ms+=frameMs; tratto.partita+=lavoro.partita; tratto.pose+=lavoro.pose; tratto.disegno+=lavoro.disegno;
  secondo.n++; secondo.ms+=frameMs;
  if(secondo.ms>=1000){ tratto.peggiore=Math.min(tratto.peggiore,1000*secondo.n/secondo.ms); secondo.ms=secondo.n=0; }
}

async function prepara(){
  mostra('Prova dei tempi: preparo…',true);
  const K=cose.giocatori.find(p=>p.mesh?.corpo?.geometriaLontana&&!p.mesh.riserva)?.mesh.corpo;
  if(!K){ fase='fine'; mostra('Prova dei tempi: i giocatori non hanno il modello leggero su questo dispositivo.'); return; }
  const lista=indici=>{ const g=new THREE.BufferGeometry(); for(const [nome,dato] of Object.entries(K.geometriaLontana.attributes)) g.setAttribute(nome,dato); g.setIndex(indici); return g; };
  // la lista di chi era lontano nella v2.98: quella del modello leggero, gli stessi punti
  liste.v298=lista(K.geometriaCampo.index);
  const semplice=new THREE.MeshLambertMaterial({ map:K.maglia.material.map }), tinte=new Map();
  materiali.semplice=semplice;
  // una copia per corpo del materiale di chi è lontano, con la tinta unita accesa (corpo.js, PROVA_TINTA_UNITA)
  materiali.tinta=C=>{ let m=tinte.get(C); if(!m&&C.materialeLontano){ const L=C.materialeLontano; m=L.clone(); m.defines={...L.defines,PROVA_TINTA_UNITA:''};
    m.onBeforeCompile=L.onBeforeCompile; m.customProgramCacheKey=L.customProgramCacheKey; tinte.set(C,m); } return m||null; };
  const qualita=[...new Set([1,cose.massimo])];
  for(const q of qualita) for(let g=0;g<PROVA_TEMPI.giri;g++) for(const v of VARIANTI_PROVA) turni.push({ q, v });
  esito={ qualita, tratti, inPartita:{ fps:tratti[0]?.fps||0, qualita:tratti[0]?.qualita||cose.qualita() },
    righe:VARIANTI_PROVA.map(v=>({ nome:v.nome, triangoli:0, oggetti:0, lontani:0, conProgramma:0, ms:{}, n:{} })) };
  fase='misura';
}

function turno(){
  const t=turni[k++], r=esito.righe[VARIANTI_PROVA.indexOf(t.v)], R=cose.renderer, gl=R.getContext();
  if(R.getPixelRatio()!==t.q) R.setPixelRatio(t.q);
  const nascosti=t.v.nascosti?cose.giocatori.filter(p=>p.mesh.g.visible):[];
  varianteProva.intero=!!t.v.intero; varianteProva.lista=t.v.lista?liste[t.v.lista]:null; varianteProva.materiale=t.v.materiale?materiali[t.v.materiale]:null;
  for(const p of nascosti) p.mesh.g.visible=false;
  if(t.v.livello){ cose.livello(t.v.livello); cose.tribune(); }
  try{
    // leggere un puntino obbliga la scheda grafica a finire l'immagine prima di andare avanti: il tempo è quello vero del disegno
    const disegna=()=>{ R.info.reset(); const s=cose.ridisegna(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,puntino); return s; };
    for(let i=0;i<PROVA_TEMPI.caldo;i++) disegna();
    const t0=adesso(); let fatti=0, passato=0, s;
    do{ s=disegna(); fatti++; passato=adesso()-t0; }while((passato<PROVA_TEMPI.durata||fatti<PROVA_TEMPI.minimo)&&fatti<PROVA_TEMPI.massimo);
    r.ms[t.q]=(r.ms[t.q]||0)+passato; r.n[t.q]=(r.n[t.q]||0)+fatti; r.triangoli=R.info.render.triangles; r.oggetti=R.info.render.calls; r.lontani=s?.lontani??0; r.conProgramma=s?.conProgramma??0;
  }finally{
    for(const p of nascosti) p.mesh.g.visible=true;
    if(t.v.livello){ cose.livello(null); cose.tribune(); }
    varianteProva.intero=false; varianteProva.lista=varianteProva.materiale=null;
  }
  if(k<turni.length){ mostra(`Prova dei tempi: ${k} di ${turni.length}. Il disegno cambia da solo.`,true); return; }
  // fine della tabella: la tela torna com'era; la partita riparte per la parte lunga, se c'è
  R.setPixelRatio(cose.qualita()); R.info.reset(); cose.ridisegna();
  for(const r of esito.righe) r.media=Object.fromEntries(esito.qualita.map(x=>[x,r.n[x]?r.ms[x]/r.n[x]:null]));
  if(!(PROVA_MINUTI>0)){ fine(); return; }
  const quanti=Math.max(1,Math.min(PROVA_TEMPI.tratti-1,Math.ceil(PROVA_MINUTI)));
  lungo=PROVA_MINUTI*60000/quanti; esito.minuti=PROVA_MINUTI; esito.colonne=quanti;
  saltate=PROVA_TEMPI.ripresa; contata=false; Object.assign(prima,TEMPI); fase='partita'; avviso();
}
const avviso=()=>mostra(`Prova dei tempi: partita, ${tratti.length} di ${esito.colonne}. Lascia lo schermo acceso e non toccarlo.`,true);

function fine(){
  const R=cose.renderer, tela=R.domElement, q=esito.qualita, cella=(r,x)=>r.n[x]?virgola(r.ms[x]/r.n[x]):'–', td='padding:0 7px;text-align:right';
  esito.schermo=`${screen.width}×${screen.height} ×${virgola(devicePixelRatio||1,2)}`; esito.tela=`${tela.clientWidth}×${tela.clientHeight}`;
  const riga=(nome,f)=>`<tr><td>${nome}</td>${tratti.map(t=>`<td style="${td}">${f(t)}</td>`).join('')}</tr>`;
  const ferma=`<table style="border-collapse:collapse;white-space:nowrap"><tr><td>la stessa immagine</td><td style="${td}">triangoli</td>${q.map(x=>`<td style="${td}">qualità ${virgola(x,2)}</td>`).join('')}</tr>`+
    esito.righe.map(r=>`<tr><td>${r.nome}</td><td style="${td}">${Math.round(r.triangoli/1000)}k</td>${q.map(x=>`<td style="${td}"><b>${cella(r,x)}</b></td>`).join('')}</tr>`).join('')+'</table>';
  const nelTempo=`<table style="border-collapse:collapse;white-space:nowrap">`+riga('in partita',t=>t.nome)+riga('immagini al secondo',t=>`<b>${Math.round(t.fps)}</b>`)+
    riga('il secondo peggiore',t=>Math.round(t.peggiore))+riga('qualità',t=>virgola(t.qualita,2))+riga('grafica',t=>({fluida:'flu.',bilanciata:'bil.',alta:'alta'})[t.livello]||t.livello)+
    riga('partita',t=>virgola(t.partita))+riga('pose',t=>virgola(t.pose))+riga('disegno',t=>virgola(t.disegno))+riga('resto',t=>virgola(t.resto))+'</table>';
  mostra(`<b>PROVA DEI TEMPI · v${__VERSIONE__}</b> · schermo ${esito.schermo} · tela ${esito.tela} · ${cose.nota()}`+
    `<div style="display:flex;flex-wrap:wrap;gap:4px 20px;margin:5px 0">${ferma}${nelTempo}</div>millesimi di secondo per immagine · <b>Fotografa lo schermo e mandami la foto.</b>`);
  fase='fine';
}

// Chiamata dal ciclo del gioco (main.js) a ogni immagine, a partita in orizzontale: true = la prova ha fermato il gioco, non aggiornare né disegnare.
// c: { renderer, ridisegna, giocatori, stato (game), massimo (la qualità piena di questo schermo), qualita() (quella in uso), nota() (visuale e
// piscina), livelloOra() (il livello di grafica in uso), livello(l) (disegna con un altro livello; null = come prima), tribune() (rifà il conto del pubblico) }
export function passoProva(frameMs,c){
  if(fase==='spenta'||fase==='fine') return fase==='fine';
  cose=c;
  if(fase==='attesa'||fase==='partita'){
    conta(frameMs);
    const gioco=c.stato.state==='play';
    if(fase==='attesa'){
      if(gioco&&++immagini===PROVA_TEMPI.scarto) apri('inizio');
      contata=gioco&&!!tratto;
      if(immagini<PROVA_TEMPI.immagine) return false;
      chiudi(); contata=false; fase='carica'; prepara();
      return true;
    }
    if(gioco&&saltate>0){ saltate--; contata=false; return false; }
    if(!tratto) apri(`${Math.round((tratti.length)*lungo/6000)/10}'`.replace('.',','));
    else if(tratto.ms>=lungo){
      chiudi();
      if(tratti.length>esito.colonne){ contata=false; fine(); return true; }
      apri(`${Math.round((tratti.length)*lungo/6000)/10}'`.replace('.',',')); avviso();
    }
    contata=gioco;
    return false;
  }
  if(fase==='misura') turno();
  return true;
}
