// PROVA DEI TEMPI (v2.98). Ale, 1/1: «Dimmi cosa provare e cosa annotare» e poi «Se vuoi che faccia test dammi il link intero». Finora ogni
// ipotesi era un indirizzo da aprire e una foto da mandare, e il contatore mostra solo le immagini al secondo, che sul telefono vanno a scatti
// (60, 30, 20): un'immagine da 18 millesimi e una da 32 danno tutte e due 30. Con ?prova il telefono fa da solo:
// - parte la partita fissa di ?misura (misura.js) e all'immagine di gioco «immagine» si ferma: la scena è la stessa a ogni avvio e in ogni versione;
// - quella scena ferma viene ridisegnata più volte in ogni variante (sotto), a tutta velocità e aspettando ogni volta che la scheda grafica abbia
//   finito davvero (si legge un puntino dalla tela): il numero è il tempo vero di un'immagine, in millesimi, senza gli scatti dello schermo;
// - le varianti si alternano per «giri» giri, così il telefono che si scalda pesa su tutte allo stesso modo; poi lo stesso alla qualità piena;
// - alla fine resta a schermo una tabella da fotografare.
// Serve solo a misurare: senza ?prova questo file non fa niente, e la lista corta (modelli/lontano-indici.json) non viene nemmeno scaricata.
import * as THREE from 'three';
import { PROVA, adesso } from './misura.js';
import { varianteProva } from './grafica/dettaglio-giocatori.js';

// immagine: l'immagine di gioco a cui ci si ferma (attacco schierato davanti alla porta, vista TV); scarto: le prime immagini di gioco che non
// contano nella media «in partita»; giri: quante volte si ripete ogni variante; caldo: disegni non contati all'inizio di ogni turno (la prima
// volta la scheda grafica prepara il programma); durata: millesimi di un turno; minimo e massimo: disegni di un turno
export const PROVA_TEMPI=Object.freeze({ immagine:500, scarto:120, giri:3, caldo:2, durata:250, minimo:4, massimo:60 });
// cosa cambia in ogni variante: vicini, completi, lista e materiale sono quelli di dettaglio-giocatori.js; nascosti: i giocatori non si disegnano
export const VARIANTI_PROVA=Object.freeze([
  { nome:'come adesso' },
  { nome:'da lontano pelle ed espressioni (v2.96)', vicini:true },
  { nome:'modello completo (v2.95)', completi:true },
  { nome:'da lontano lista corta', lista:'corta' },
  { nome:'da lontano colore semplice', materiale:true },
  { nome:'giocatori di tre triangoli', lista:'tre' },
  { nome:'senza giocatori', nascosti:true },
]);

let fase=PROVA?'attesa':'spenta', immagini=0, msPartita=0, contate=0, turni=[], k=0, pannello=null, liste={}, semplice=null, esito=null, cose=null;
const puntino=new Uint8Array(4), virgola=(v,c=1)=>v.toFixed(c).replace('.',',');
export const statoProva=()=>({ fase, turno:k, turni:turni.length, esito });

function mostra(html,inAlto){
  if(!pannello){ pannello=document.createElement('div'); pannello.id='provaTempi'; document.body.appendChild(pannello); }
  pannello.style.cssText='position:fixed;left:50%;z-index:2000;transform:translate(-50%,'+(inAlto?'0':'-50%')+');top:'+(inAlto?'max(8px,env(safe-area-inset-top))':'50%')+
    ';background:rgba(4,16,28,.95);color:#fff;font:13px/1.3 system-ui,-apple-system,sans-serif;padding:8px 14px;border-radius:10px;width:max-content;max-width:94vw;max-height:94vh;overflow:auto;pointer-events:none';
  pannello.innerHTML=html;
}

async function prepara(){
  mostra('Prova dei tempi: preparo…',true);
  const K=cose.giocatori.find(p=>p.mesh?.corpo?.geometriaLontana&&!p.mesh.riserva)?.mesh.corpo;
  if(!K){ fase='fine'; mostra('Prova dei tempi: i giocatori non hanno il modello leggero su questo dispositivo.'); return; }
  const lista=indici=>{ const g=new THREE.BufferGeometry(); for(const [nome,dato] of Object.entries(K.geometriaLontana.attributes)) g.setAttribute(nome,dato); g.setIndex(indici); return g; };
  try{
    const { default:dati }=await import('./grafica/modelli/lontano-indici.json');
    if(dati.vertici===K.geometriaLontana.attributes.position.count) liste.corta=lista(dati.indici);
  }catch(e){ console.error('Prova dei tempi: lista corta',e); }
  liste.tre=lista(Array.from(K.geometriaLontana.index.array.slice(0,3)));
  semplice=new THREE.MeshLambertMaterial({ map:K.maglia.material.map });
  const qualita=[...new Set([1,cose.massimo])];
  for(const q of qualita) for(let g=0;g<PROVA_TEMPI.giri;g++) for(const v of VARIANTI_PROVA) if(!v.lista||liste[v.lista]) turni.push({ q, v });
  esito={ qualita, inPartita:{ fps:contate?1000*contate/msPartita:0, qualita:cose.qualita() }, righe:VARIANTI_PROVA.map(v=>({ nome:v.nome, triangoli:0, oggetti:0, lontani:0, ms:{}, n:{} })) };
  fase='misura';
}

function turno(){
  const t=turni[k++], r=esito.righe[VARIANTI_PROVA.indexOf(t.v)], R=cose.renderer, gl=R.getContext();
  if(R.getPixelRatio()!==t.q) R.setPixelRatio(t.q);
  const nascosti=t.v.nascosti?cose.giocatori.filter(p=>p.mesh.g.visible):[];
  varianteProva.vicini=!!t.v.vicini; varianteProva.completi=!!t.v.completi; varianteProva.lista=t.v.lista?liste[t.v.lista]:null; varianteProva.materiale=t.v.materiale?semplice:null;
  for(const p of nascosti) p.mesh.g.visible=false;
  try{
    // leggere un puntino obbliga la scheda grafica a finire l'immagine prima di andare avanti: il tempo è quello vero del disegno
    const disegna=()=>{ R.info.reset(); const s=cose.ridisegna(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,puntino); return s; };
    for(let i=0;i<PROVA_TEMPI.caldo;i++) disegna();
    const t0=adesso(); let fatti=0, passato=0, s;
    do{ s=disegna(); fatti++; passato=adesso()-t0; }while((passato<PROVA_TEMPI.durata||fatti<PROVA_TEMPI.minimo)&&fatti<PROVA_TEMPI.massimo);
    r.ms[t.q]=(r.ms[t.q]||0)+passato; r.n[t.q]=(r.n[t.q]||0)+fatti; r.triangoli=R.info.render.triangles; r.oggetti=R.info.render.calls; r.lontani=s?.lontani??0;
  }finally{
    for(const p of nascosti) p.mesh.g.visible=true;
    varianteProva.vicini=varianteProva.completi=false; varianteProva.lista=varianteProva.materiale=null;
  }
  if(k<turni.length){ mostra(`Prova dei tempi: ${k} di ${turni.length}. Il disegno cambia da solo.`,true); return; }
  // fine: la tela torna com'era e resta la tabella
  R.setPixelRatio(cose.qualita()); R.info.reset(); cose.ridisegna();
  const tela=R.domElement, q=esito.qualita, cella=(r,x)=>r.n[x]?virgola(r.ms[x]/r.n[x]):'–';
  for(const r of esito.righe) r.media=Object.fromEntries(q.map(x=>[x,r.n[x]?r.ms[x]/r.n[x]:null]));
  esito.schermo=`${screen.width}×${screen.height} ×${virgola(devicePixelRatio||1,2)}`; esito.tela=`${tela.clientWidth}×${tela.clientHeight}`;
  mostra(`<b>PROVA DEI TEMPI · v${__VERSIONE__}</b> · schermo ${esito.schermo} · tela ${esito.tela}<br>${cose.nota()}<br>`+
    `in partita ${Math.round(esito.inPartita.fps)} immagini al secondo a qualità ${virgola(esito.inPartita.qualita,2)}`+
    `<table style="border-collapse:collapse;margin:6px 0;white-space:nowrap"><tr><td></td><td style="padding:0 10px;text-align:right">triangoli</td>${q.map(x=>`<td style="padding:0 10px;text-align:right">qualità ${virgola(x,2)}</td>`).join('')}</tr>`+
    esito.righe.map(r=>`<tr><td>${r.nome}</td><td style="padding:0 10px;text-align:right">${Math.round(r.triangoli/1000)}k</td>${q.map(x=>`<td style="padding:0 10px;text-align:right"><b>${cella(r,x)}</b></td>`).join('')}</tr>`).join('')+
    `</table>millesimi di secondo per immagine, a tutta velocità<br><b>Fotografa lo schermo e mandami la foto.</b>`);
  fase='fine';
}

// Chiamata dal ciclo del gioco (main.js) a ogni immagine, a partita in orizzontale: true = la prova ha fermato il gioco, non aggiornare né disegnare.
// c: { renderer, ridisegna, giocatori, stato (game), massimo (la qualità piena di questo schermo), qualita() (quella in uso), nota() (visuale e piscina) }
export function passoProva(frameMs,c){
  if(fase==='spenta') return false;
  if(fase==='attesa'){
    if(c.stato.state!=='play') return false;
    if(++immagini>PROVA_TEMPI.scarto){ msPartita+=frameMs; contate++; }
    if(immagini<PROVA_TEMPI.immagine) return false;
    cose=c; fase='carica'; prepara();
    return true;
  }
  if(fase==='misura') turno();
  return true;
}
