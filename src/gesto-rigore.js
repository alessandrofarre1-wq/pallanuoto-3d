// Dal pallone alla porta: la fine del trascinamento determina il punto di mira.
// Altrove in campo resta disponibile il lancio relativo. In porta un movimento
// lento permette di scivolare sulla linea e una spinta rapida comanda il tuffo.
import { Raycaster, Vector2, Vector3 } from 'three';
import { clamp } from './costanti.js';
import { game, goalX } from './stato.js';
import { RIGORE_GESTO as RG } from './taratura.js';

const dolce=(a,b,x)=>{ const k=clamp((x-a)/(b-a),0,1); return k*k*(3-2*k); };
// Dallo spostamento sullo schermo (destra e alto positivi) al punto della porta vista da dietro chi tira: x a destra, y altezza in metri.
// Di lato o poco in su = angolo basso; in diagonale = angolo alto; dritto in su = sopra la testa.
export function puntoDaGesto(destra,alto,forza=1){
  const g=Math.atan2(alto,Math.abs(destra))*180/Math.PI, k=clamp(forza,0,1);
  const lato=1-dolce(RG.sopra[0],RG.sopra[1],g), quota=RG.quota[0]+(RG.quota[1]-RG.quota[0])*dolce(RG.angolo[0],RG.angolo[1],g);
  return { x:(Math.sign(destra)||1)*lato*(RG.vicino+(RG.largo-RG.vicino)*k), y:RG.mezza+(quota-RG.mezza)*(.4+.6*k) };
}
// Ultimo tratto del percorso del dito: punti { x, y, t } in pixel e millisecondi, «scala» = lato corto dello schermo / 390.
// Il punto di svolta è il più lontano dall'arrivo negli ultimi RG.finestra ms: tirare indietro il dito e poi lanciarlo conta solo il lancio.
export function leggiGesto(punti,scala=1){
  const b=punti.at(-1); if(!b||punti.length<2) return null;
  let i0=punti.length-1, lungo=0;
  for(let i=punti.length-2;i>=0&&b.t-punti[i].t<=RG.finestra;i--){ const d=Math.hypot(b.x-punti[i].x,b.y-punti[i].y); if(d>=lungo){ lungo=d; i0=i; } }
  if(lungo<RG.minimo*scala) return null;
  const a=punti[i0]; let strada=0; for(let i=i0+1;i<punti.length;i++) strada+=Math.hypot(punti[i].x-punti[i-1].x,punti[i].y-punti[i-1].y);
  const velocita=lungo/scala/Math.max(16,b.t-a.t)*1000, storto=strada/lungo-1;
  return { destra:b.x-a.x, alto:a.y-b.y, forza:clamp(lungo/(RG.pieno*scala),0,1), velocita, durata:(b.t-a.t)/1000,
    errore:clamp(storto*RG.storto,0,RG.massimo)+RG.massimo*(1-clamp(velocita/RG.svelto,0,1)) };
}

// ---- dito, uno solo ----
let dito=null, pronto=null, rigorePronto=null, levetta=null;
const lato=()=>Math.min(innerWidth,innerHeight)/390;
// chi para può partire anche a braccio già lanciato o con la palla in volo: tardi, ma il portiere si muove
const inMira=()=>{ const A=game.arcade; if(!A||game.state!=='play') return null;
  return A.ruolo==='parata'?A.tuffoT==null?'parata':null:A.fase==='mira'&&!A.s.act?'tiro':null; };
const raggio=new Raycaster(), ndc=new Vector2(), schermo=new Vector3();
// Il renderer collega la stessa camera e la stessa sfera che vede chi gioca.
let inquadratura=null;
export function collegaVistaRigore(camera,pallone,tela){
  inquadratura={camera,pallone,tela};
}
function prendePalla(x,y){
  if(!inquadratura)return false;
  const {camera,pallone,tela}=inquadratura, r=tela.getBoundingClientRect();
  schermo.copy(pallone.position).project(camera);
  const sx=r.left+(schermo.x+1)*r.width/2, sy=r.top+(1-schermo.y)*r.height/2;
  return schermo.z<1&&Math.hypot(x-sx,y-sy)<=Math.max(28,32*lato());
}
// La porta è un piano verticale. Si usa la camera dell'ultimo fotogramma
// così l'arrivo del dito significa lo stesso su entrambi i lati della vasca.
function miraSullaPorta(x,y){
  const {camera,tela}=inquadratura, A=game.arcade, r=tela.getBoundingClientRect();
  ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
  raggio.setFromCamera(ndc,camera);
  const {origin,direction}=raggio.ray;
  if(Math.abs(direction.x)<.001)return null;
  const t=(goalX(A.s.team)-origin.x)/direction.x;
  if(t<=0)return null;
  return {x:clamp((origin.z+t*direction.z)*A.s.team.dir,-2,2),y:clamp(origin.y+t*direction.y,.08,1.35)};
}
function concludi(g,contatto=null){
  if(!g)return;
  // Il tuffo comincia appena riconosciuta la spinta. Su uno schermo ad alta
  // frequenza il dito a quel punto ha fatto pochi centimetri: lo slancio
  // si legge anche dalla velocità, altrimenti gli angoli restano irraggiungibili.
  const spinta=contatto?.ruolo==='parata'
    ?Math.max(g.forza,clamp((g.velocita/RG.svelto-.45)/.85,0,1)):g.forza;
  const p=contatto?.dallaPalla?miraSullaPorta(contatto.ultimo.x,contatto.ultimo.y):puntoDaGesto(g.destra,g.alto,spinta);
  if(!p)return;
  rigorePronto=game.arcade;
  pronto={x:p.x,y:p.y,errore:g.errore,durata:g.durata||0};
  if(contatto?.dallaPalla)pronto.frusta=clamp(g.velocita/1000,0,1);
}
export function appoggiaDito(id,x,y,t){
  const ruolo=inMira();if(!ruolo||dito)return false;
  const primo={x,y,t};
  dito={id,ruolo,rigore:game.arcade,inizio:primo,ultimo:primo,punti:[primo],mosso:t,partito:null,
    dallaPalla:ruolo==='tiro'&&prendePalla(x,y),postura:0};
  mostra();return true;
}
export function muoviDito(id,x,y,t){
  if(dito?.id!==id)return false;
  const p=dito.punti,u=dito.ultimo;
  if(Math.hypot(x-u.x,y-u.y)<.5)return true;
  dito.ultimo={x,y,t};p.push(dito.ultimo);
  if(p.length>90)p.shift();
  dito.mosso=t;
  const g=leggiGesto(p,lato());
  if(dito.ruolo==='parata'){
    const dx=x-dito.inizio.x, dy=y-dito.inizio.y;
    if(g&&g.forza>=RG.tuffo&&g.velocita>=RG.svelto*.78){concludi(g,dito);chiudiDito();}
    else if(Math.abs(dx)>Math.abs(dy))dito.postura=clamp(dx/(85*lato()),-1,1);
  }else if(g&&g.velocita>=RG.svelto&&g.alto>0)dito.partito??=t;
  return true;
}
export function alzaDito(id,t,x,y){
  if(dito?.id!==id)return false;
  if(Number.isFinite(x)&&Number.isFinite(y))muoviDito(id,x,y,t);
  if(!dito)return true;
  const g=t-dito.mosso<RG.pausa?leggiGesto(dito.punti,lato()):null;
  if(dito.ruolo==='tiro')concludi(g,dito);
  else if(g&&g.velocita>=RG.svelto*.78)concludi(g,dito);
  else if(t-dito.inizio.t<250&&Math.hypot(dito.ultimo.x-dito.inizio.x,dito.ultimo.y-dito.inizio.y)<RG.minimo*lato()){
    rigorePronto=game.arcade;pronto={x:0,y:RG.mezza,errore:0};
  }
  chiudiDito();return true;
}
export function cancellaDito(id){
  if(dito?.id!==id)return false;
  if(dito.ruolo==='tiro'&&game.arcade===dito.rigore){game.arcade.s.charging=false;game.arcade.s.chargeT=0;game.arcade.tenuto=0;}
  chiudiDito();return true;
}
function chiudiDito(){if(dito)sfuma();dito=null;}
export function annullaGesto(){if(dito)cancellaDito(dito.id);
  pronto=rigorePronto=levetta=null;if(vista)vista.g.style.opacity=0;}
// ---- levetta destra del controller: indietro carica, poi una spinta verso l'angolo; in porta basta la spinta ----
export function levettaDestra(x,y){
  const ruolo=inMira(), m=Math.hypot(x,y); if(!ruolo){ levetta=null; return false; }
  levetta??={ carica:false, libera:m<.4 }; if(m<.4) levetta.libera=true;
  if(ruolo==='tiro'){
    if(y>.55&&Math.abs(x)<.6) levetta.carica=true;
    else if(levetta.carica&&m>.75&&y<.35){ concludi({ destra:x, alto:-y, forza:1, errore:0 }); levetta.carica=false; }
    return levetta.carica;
  }
  if(levetta.libera&&m>.75){ levetta.libera=false; concludi({ destra:x, alto:-y, forza:1, errore:0 }); }
  return false;
}
// Letto una volta per fotogramma da pollInput: tieni = il braccio resta carico; punto = gesto concluso; fermo = partito e fermato a metà
export function leggiRigore(t){
  if(dito&&(dito.rigore!==game.arcade||!inMira()))chiudiDito();
  const punto=rigorePronto===game.arcade?pronto:null; pronto=rigorePronto=null;
  const fermo=!!dito&&dito.ruolo==='tiro'&&dito.partito!=null&&t-dito.mosso>RG.fermo;
  disegna(); return {tieni:dito?.ruolo==='tiro', punto, fermo, postura:dito?.ruolo==='parata'?dito.postura:0};
}

// ---- disegno: anello di carica attorno al dito e scia del movimento ----
let vista=null;
const NS='http://www.w3.org/2000/svg', RAGGIO=38, GIRO=2*Math.PI*RAGGIO;
function mostra(){
  if(!vista){
    const g=document.createElementNS(NS,'svg'); g.id='gestoRigore'; g.setAttribute('aria-hidden','true');
    const crea=(n,c)=>{ const e=document.createElementNS(NS,n); e.setAttribute('class',c); g.append(e); return e; };
    vista={ g, scia:crea('polyline','gr-scia'), base:crea('circle','gr-base'), anello:crea('circle','gr-anello') };
    for(const c of [vista.base,vista.anello]) c.setAttribute('r',RAGGIO); vista.anello.style.strokeDasharray=GIRO; document.body.append(g);
  }
  vista.g.classList.remove('via'); vista.g.style.opacity=1; disegna();
}
function sfuma(){ if(vista){ vista.g.classList.add('via'); vista.g.style.opacity=0; } }
function disegna(){
  if(!dito||!vista) return;
  const p=dito.punti, u=p.at(-1), A=game.arcade, tiro=dito.ruolo==='tiro', k=tiro?clamp((A?.tenuto||0)/.9,0,1):0;
  vista.scia.setAttribute('points',p.slice(-24).map(q=>q.x.toFixed(1)+','+q.y.toFixed(1)).join(' '));
  for(const c of [vista.base,vista.anello]){ c.setAttribute('cx',u.x); c.setAttribute('cy',u.y); c.style.display=tiro?'':'none'; }
  vista.anello.style.strokeDashoffset=GIRO*(1-k); vista.g.classList.toggle('pronto',k>=.93);
}
