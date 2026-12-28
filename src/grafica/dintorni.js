// Dintorni della piscina (v1.00). Ale: «Possiamo mettere uno sfondo più reale alla piscina. Ora sembra che sia sospesa nel vuoto»;
// «le piscine di solito non sono all'aperto. Se vuoi farla all'aperto allora ispirati a quella di Recco a Punta Sant'Anna».
// La vasca resta all'aperto (sole, cielo e acqua sono già tarati per la luce del giorno) e diventa una punta sul mare, come a Punta
// Sant'Anna: mare a sud, a est e a ovest; a nord, dietro la tribuna, il paese con le case liguri, il campanile e il viadotto della
// ferrovia, le fasce di ulivi e l'Appennino; lontano, a est, il promontorio di Portofino con Camogli e, a ovest, la costa verso Genova.
// È un'ispirazione, non una copia. Un solo oggetto disegnato con circa 1.100 triangoli, cielo compreso: prende il posto dello sfondo di
// Three.js (anche quello una chiamata), quindi nessuna chiamata in più sul telefono. Il cielo è legato all'orizzonte vero (prima un
// gradiente fisso sullo schermo). Il pubblico 3D usa come sempre il margine che resta fino a 149.500 triangoli (stimacostoScena conta
// anche questo oggetto).
// Nessun caso: i disegni usano un hash fisso (sempre gli stessi), così la sequenza di rndGrafica di arena, corpi e acqua non si sposta.
import { shaderSegniCampo } from './segni-campo.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Quote e distanze (m). Il bordo vasca è a 0,30: sotto, il muro scende sugli scogli fino al mare.
export const DINTORNI=Object.freeze({
  mare:-2.6,          // livello del mare
  raggioMare:262,     // il mare finisce prima del piano lontano della camera (300 m)
  paese:125,          // nastro del paese e della collina, a nord dietro la tribuna
  appennino:212,      // nastro dei monti dietro il paese
  lontano:256,        // Portofino (est) e la costa verso Genova (ovest)
  nebbia:Object.freeze({colore:0xcfe6f5,vicino:90,lontano:520}),
});
const NEBBIA='#cfe3ef';

// ---------- disegno: hash, rumore e colori ----------
function h(n){ n|=0; n=Math.imul(n^(n>>>16),0x7feb352d); n=Math.imul(n^(n>>>15),0x846ca68b); n^=n>>>16; return (n>>>0)/4294967296; }
function liscio(t,seme){ const i=Math.floor(t),f=t-i,s=f*f*(3-2*f); return h(i*374761+seme*668265)*(1-s)+h((i+1)*374761+seme*668265)*s; }
function profilo(t,seme,ottave=4){ let v=0,a=1,q=1,tot=0; for(let o=0;o<ottave;o++){ v+=liscio(t*q,seme+o*31)*a; tot+=a; a*=0.5; q*=2.03; } return v/tot; }
function rgb(c){ const n=parseInt(c.slice(1),16); return [n>>16&255,n>>8&255,n&255]; }
function mix(c1,c2,k){ const a=rgb(c1),b=rgb(c2); return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')})`; }
const smooth=(a,b,t)=>{ const k=Math.min(1,Math.max(0,(t-a)/(b-a))); return k*k*(3-2*k); };
// facciate liguri: ocra, giallo, arancio, rosa, salmone, crema, rosso mattone
const FACCIATE=['#e3b04f','#f0c766','#dc8a4f','#e8a99a','#e29373','#f1dcae','#c9644a','#efd08c','#e6b8a2','#d9a05b'];
const PERSIANE=['#3f6b4c','#2f5a3e','#4d7a55','#6f4b32'];

function tela(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
// Tele disegnate una volta al via dal processore (willReadFrequently): migliaia di piccole forme con ritagli e la lettura della
// riga di bordo. Con la tela accelerata il browser delle prove (scheda grafica simulata) impiegava circa 25 s a ogni apertura
// della pagina (3,6 s prima dei dintorni); un browser vero le disegna comunque in pochi millisecondi.
function pennello(c){ return c.getContext('2d',{willReadFrequently:true}); }
function texture(c){ const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }

// Il cielo usa le ultime 160 righe libere dell'atlante lontano. Il 90% della fascia
// descrive la cupola sopra l'orizzonte, il resto sfuma nel mare lontano.
const RIGA_CIELO=864, ALTEZZA_CIELO=160;
function campoNuvole(colonne,righe,seme){
  const nodi=Float32Array.from({length:colonne*(righe+1)},(_,i)=>h(seme+i));
  return (u,v)=>{
    const x=u*colonne, y=v*righe, ix=Math.floor(x), iy=Math.min(Math.floor(y),righe-1);
    const fx=smooth(0,1,x-ix), fy=smooth(0,1,y-iy);
    const sx=iy*colonne+ix%colonne, dx=iy*colonne+(ix+1)%colonne;
    const basso=nodi[sx]+(nodi[dx]-nodi[sx])*fx;
    const alto=nodi[sx+colonne]+(nodi[dx+colonne]-nodi[sx+colonne])*fx;
    return basso+(alto-basso)*fy;
  };
}

// v1.47: di sera (impianto «Di sera») lo stesso cielo passa dal blu notte all'arancio del tramonto sull'orizzonte, con le nuvole in
// controluce e qualche stella; di giorno colori e nuvole sono quelli di sempre.
const CIELO_GIORNO=[[0,'#397caf'],[0.47,'#5d9dcc'],[0.72,'#84b8dc'],[0.86,'#bddeeb'],[0.90,'#d7e8ee'],[0.93,'#b3cfde'],[1,'#789eb7']];
const CIELO_SERA=[[0,'#0f1636'],[0.42,'#232f63'],[0.66,'#4c4a86'],[0.79,'#a8628a'],[0.86,'#e98d63'],[0.90,'#f6bb7c'],[0.93,'#8a5f74'],[1,'#2e3352']];
export function dipingiCielo(x,sera=false){
  // L'azimut si chiude sullo stesso meridiano. Le masse di vapore e le ombre
  // sono dipinte una volta; durante l'azione basta il campione dell'atlante.
  const w=1024, hh=ALTEZZA_CIELO, c=tela(w,hh), ctx=pennello(c);
  const fondo=ctx.createLinearGradient(0,0,0,hh);
  for(const [quota,colore] of sera?CIELO_SERA:CIELO_GIORNO){
    fondo.addColorStop(quota,colore);
  }
  ctx.fillStyle=fondo; ctx.fillRect(0,0,w,hh);
  const immagine=ctx.getImageData(0,0,w,hh);
  const masse=campoNuvole(14,15,6071), ciuffi=campoNuvole(37,34,1703), bordi=campoNuvole(86,83,1331);
  // Luce alla stessa longitudine della direzionale della vasca (-10,30,14).
  const azimutSole=Math.atan2(14,-10);
  const luce=Float32Array.from({length:w},(_,i)=>(1+Math.cos((i/w-0.5)*Math.PI*2-azimutSole))*0.5);
  for(let r=0;r<hh;r++){
    const quota=1-r/(hh*0.9), fascia=smooth(0.01,0.07,quota)*(1-smooth(0.24,0.36,quota));
    for(let i=0;i<w;i++){
      const u=i/w, j=(r*w+i)*4, sole=luce[i], aria=sole*sole*(1-Math.min(1,Math.abs(quota)*2));
      let nube=0, ombra=0;
      if(fascia>0){
        const dettaglio=ciuffi(u,quota), rilievo=masse(u,quota)*0.63+dettaglio*0.26+bordi(u,quota)*0.11;
        nube=smooth(0.54,0.72,rilievo)*fascia*(0.66+sole*0.15);
        ombra=(1-dettaglio)*0.7;
      }
      const d=immagine.data;
      if(sera){
        // nuvole viola in controluce, accese d'arancio dal lato del sole che tramonta
        d[j]+=aria*26+nube*(118+sole*96-ombra*40-d[j]);
        d[j+1]+=aria*9+nube*(78+sole*44-ombra*30-d[j+1]);
        d[j+2]+=nube*(112-ombra*30-d[j+2]);
        if(quota>0.42&&h(r*7919+i*104729)>0.9986){ const k=0.45+0.55*h(i*31+r); d[j]+=(236-d[j])*k; d[j+1]+=(238-d[j+1])*k; d[j+2]+=(250-d[j+2])*k; }
        continue;
      }
      d[j]+=aria*13+nube*(248-ombra*33-d[j]);
      d[j+1]+=aria*5+nube*(248-ombra*23-d[j+1]);
      d[j+2]+=nube*(247-ombra*11-d[j+2]);
    }
  }
  ctx.putImageData(immagine,0,0);
  x.drawImage(c,0,RIGA_CIELO,2048,hh);
}

// ---------- atlante lontano (2048×1024): paese, Appennino, Portofino, ponente ----------
// Ogni nastro ha la sua cella [x, y, larghezza, altezza] in pixel, con la base in basso. Tra una cella e l'altra 16 righe: le prime 8
// ripetono l'ultima riga della cella sopra, le altre restano trasparenti. Senza, da lontano (mipmap) il piede di una cella colava
// sulla cima trasparente di quella sotto e disegnava una riga tratteggiata nel cielo.
const FUGA=16, BORDO_FUGA=8;
export const CELLE_LONTANE=Object.freeze({
  paese:Object.freeze([0,0,2048,360]),
  appennino:Object.freeze([0,360+FUGA,2048,240]),
  portofino:Object.freeze([0,616+2*FUGA,1024,192]),
  ponente:Object.freeze([1024,616+2*FUGA,1024,112]),
});
// Nastri: raggio, angoli (gradi; 0 = +x, -90 = nord, cioè -z), base e altezza (m).
const NASTRI=Object.freeze({
  paese:{r:DINTORNI.paese,da:-170.9,a:-9.1,base:0.3},
  appennino:{r:DINTORNI.appennino,da:-176,a:-4,base:DINTORNI.mare},
  portofino:{r:DINTORNI.lontano,da:-22,a:38,base:DINTORNI.mare},
  ponente:{r:DINTORNI.lontano,da:140,a:212,base:DINTORNI.mare},
});
function lunghezzaNastro(n){ return n.r*(n.a-n.da)*Math.PI/180; }
// altezza di ogni nastro: stessi pixel per metro in orizzontale e in verticale (l'Appennino ha 240 righe per 74,6 m)
const ALTEZZE=Object.freeze(Object.fromEntries(Object.entries(NASTRI).map(([k,n])=>[k,k==='appennino'?74.6:CELLE_LONTANE[k][3]*lunghezzaNastro(n)/CELLE_LONTANE[k][2]])));

function casaLigure(x,X,base,w,hh,s,colore,{nebbia=0,persiane=true,portici=true,seme=0}={}){
  // X,base in pixel (base = riga del piede); w,hh in metri; s = pixel per metro
  const W=w*s, Hh=hh*s, top=base-Hh, col=mix(colore,NEBBIA,nebbia);
  x.fillStyle=col; x.fillRect(X,top,W,Hh);
  // ombra laterale e fascia sotto il tetto
  x.fillStyle='rgba(60,40,30,.10)'; x.fillRect(X+W*0.82,top,W*0.18,Hh);
  x.fillStyle=mix('#f4efe2',NEBBIA,nebbia); x.fillRect(X,top+0.55*s,W,Math.max(1,0.35*s));
  // tetto in ardesia
  x.fillStyle=mix(h(seme*7)<0.75?'#666b70':'#a95a3e',NEBBIA,nebbia); x.fillRect(X-0.3*s,top-0.8*s,W+0.6*s,0.8*s);
  const piani=Math.floor((hh-1.2)/3.1), campate=Math.max(1,Math.floor(w/3.2)), passo=W/campate;
  const pers=mix(PERSIANE[Math.floor(h(seme*13)*PERSIANE.length)],NEBBIA,nebbia), vetro=mix('#2b3036',NEBBIA,nebbia*0.8);
  for(let p=0;p<piani;p++){
    const fondo=base-(p*3.1)*s;
    for(let c=0;c<campate;c++){
      const cx=X+passo*(c+0.5), fw=Math.max(1.5,1.1*s), fh=Math.max(2,1.6*s), fy=fondo-2.35*s;
      if(p===0&&portici){
        // piano terra: portici o negozi con tende
        x.fillStyle=vetro; x.beginPath(); x.moveTo(cx-fw,fondo); x.lineTo(cx-fw,fondo-1.6*s); x.arc(cx,fondo-1.6*s,fw,Math.PI,0); x.lineTo(cx+fw,fondo); x.fill();
        if(h(seme*31+c)<0.4){ x.fillStyle=mix(['#c9403a','#2f6f9f','#3d8a57','#e0a23a'][c%4],NEBBIA,nebbia); x.fillRect(cx-fw*1.15,fondo-2.6*s,fw*2.3,0.5*s); }
        continue;
      }
      x.fillStyle=mix('#f6f1e4',NEBBIA,nebbia); x.fillRect(cx-fw/2-0.15*s,fy-0.15*s,fw+0.3*s,fh+0.3*s);
      x.fillStyle=vetro; x.fillRect(cx-fw/2,fy,fw,fh);
      if(persiane&&h(seme*97+p*11+c)<0.85){
        x.fillStyle=pers;
        const chiusa=h(seme*53+p*7+c*3)<0.3;
        if(chiusa) x.fillRect(cx-fw/2,fy,fw,fh);
        else{ x.fillRect(cx-fw/2-0.55*s,fy,0.5*s,fh); x.fillRect(cx+fw/2+0.05*s,fy,0.5*s,fh); }
      }
      if(p>0&&h(seme*71+p)<0.25){ x.fillStyle=mix('#3a3f44',NEBBIA,nebbia); x.fillRect(cx-fw*0.9,fondo-0.95*s,fw*1.8,Math.max(1,0.12*s)); }
    }
  }
}

function palma(x,X,base,s,alta,seme){
  const t=alta*s, curva=(h(seme)-0.5)*2.2*s;
  x.strokeStyle='#8a6d4c'; x.lineWidth=Math.max(1.5,0.45*s); x.lineCap='round';
  x.beginPath(); x.moveTo(X,base); x.quadraticCurveTo(X+curva*0.2,base-t*0.5,X+curva,base-t); x.stroke();
  const cx=X+curva, cy=base-t;
  for(let i=0;i<9;i++){
    const a=-Math.PI*0.95+i*(Math.PI*0.9/8)+(h(seme*9+i)-0.5)*0.25, l=(3.2+h(seme*5+i)*1.4)*s;
    x.strokeStyle=i%2?'#3c7034':'#4d8a3e'; x.lineWidth=Math.max(1.2,0.55*s);
    x.beginPath(); x.moveTo(cx,cy); x.quadraticCurveTo(cx+Math.cos(a)*l*0.6,cy+Math.sin(a)*l*0.6-0.9*s,cx+Math.cos(a)*l,cy+Math.sin(a)*l*0.55+1.4*s); x.stroke();
  }
}

function pino(x,X,base,s,alto,seme,nebbia=0){
  x.strokeStyle=mix('#6d5640',NEBBIA,nebbia); x.lineWidth=Math.max(1,0.35*s);
  x.beginPath(); x.moveTo(X,base); x.lineTo(X+(h(seme)-0.5)*s,base-alto*s*0.75); x.stroke();
  x.fillStyle=mix('#355e33',NEBBIA,nebbia);
  x.beginPath(); x.ellipse(X+(h(seme)-0.5)*s,base-alto*s*0.82,alto*s*0.42,alto*s*0.16,0,0,Math.PI*2); x.fill();
  x.fillStyle=mix('#43703c',NEBBIA,nebbia);
  x.beginPath(); x.ellipse(X+(h(seme)-0.5)*s-alto*s*0.08,base-alto*s*0.86,alto*s*0.28,alto*s*0.09,0,0,Math.PI*2); x.fill();
}

function cipresso(x,X,base,s,alto,nebbia=0){
  x.fillStyle=mix('#2c4a2f',NEBBIA,nebbia);
  x.beginPath(); x.ellipse(X,base-alto*s/2,0.75*s,alto*s/2,0,0,Math.PI*2); x.fill();
}

// A: il paese sul mare con la collina a fasce, il viadotto e il campanile
function dipingiPaese(x,[ox,oy,w,hc]){
  const n=NASTRI.paese, s=w/lunghezzaNastro(n), base=oy+hc;
  x.save(); x.translate(ox,0); x.beginPath(); x.rect(0,oy,w,hc); x.clip();
  // collina: più alta dietro il centro del paese, scende verso il mare alle estremità
  const cima=X=>{
    const t=X/w, bordo=smooth(0,0.14,t)*smooth(0,0.14,1-t);
    return (5+bordo*(11+14*profilo(X/170,3)+6*Math.sin(Math.PI*t)))*s;
  };
  x.beginPath(); x.moveTo(0,base);
  for(let X=0;X<=w;X+=4) x.lineTo(X,base-cima(X));
  x.lineTo(w,base); x.closePath();
  const verde=x.createLinearGradient(0,base-36*s,0,base);
  verde.addColorStop(0,'#3f6a3c'); verde.addColorStop(0.55,'#5d8549'); verde.addColorStop(1,'#7a9658');
  x.fillStyle=verde; x.fill();
  x.save(); x.clip();
  // fasce di ulivi: righe chiare ondulate e chiome grigioverdi
  for(let r=0;r<34;r++){
    const y0=base-(3+r*1.35)*s;
    x.strokeStyle='rgba(150,168,110,.28)'; x.lineWidth=Math.max(1,0.25*s); x.beginPath();
    for(let X=0;X<=w;X+=8) x.lineTo(X,y0+Math.sin(X*0.013+r)*0.6*s);
    x.stroke();
  }
  for(let i=0;i<2600;i++){
    const X=h(i*3+1)*w, y=base-h(i*3+2)*36*s;
    if(base-y>cima(X)-0.6*s) continue;
    x.fillStyle=['#6f8a58','#879a66','#4f7442','#5f7f4c','#97a874'][Math.floor(h(i*3+3)*5)];
    x.beginPath(); x.ellipse(X,y,(0.7+h(i)*0.9)*s,(0.45+h(i+7)*0.4)*s,0,0,Math.PI*2); x.fill();
  }
  // ville sparse sulla collina
  for(let i=0;i<34;i++){
    const X=(0.08+0.84*h(i*17+5))*w, cimaX=cima(X)/s, q=14+h(i*17+6)*Math.max(2,cimaX-18);
    if(q>cimaX-3) continue;
    casaLigure(x,X,base-q*s,4+h(i*17+7)*6,3.5+h(i*17+8)*4,s,FACCIATE[Math.floor(h(i*17+9)*FACCIATE.length)],{nebbia:0.12,portici:false,seme:i+500});
  }
  for(let i=0;i<28;i++){ const X=(0.05+0.9*h(i*23+1))*w, q=(12+h(i*23+2)*16); if(q<cima(X)/s-6) cipresso(x,X,base-q*s,s,6+h(i*23+3)*5,0.05); }
  x.restore();
  // viadotto della ferrovia: archi in pietra a metà collina
  {
    const da=0.17*w, a=0.72*w, r=5*s, pila=2.6*s, passo=2*r+pila, imposta=16*s, impalcato=24.5*s;
    x.fillStyle='#c8baa0';
    for(let X=da;X<a;X+=passo){
      x.beginPath();
      x.rect(X,base-impalcato,passo,impalcato);
      x.moveTo(X+pila,base); x.lineTo(X+pila,base-imposta); x.arc(X+pila+r,base-imposta,r,Math.PI,0); x.lineTo(X+pila+2*r,base); x.closePath();
      x.fill('evenodd');
    }
    x.fillStyle='#a8997f'; x.fillRect(da,base-impalcato,a-da,0.8*s);
    x.fillStyle='#e4d9c2'; x.fillRect(da,base-impalcato-0.9*s,a-da,0.9*s);
  }
  // seconda fila di case, più in alto sul pendio e un po' nella foschia
  for(let i=0,X=0.07*w;X<0.93*w;i++){
    const larga=7+h(i*41+1)*9, q=6+h(i*41+2)*8, alta=8+h(i*41+3)*7;
    casaLigure(x,X,base-q*s,larga,alta,s,FACCIATE[Math.floor(h(i*41+4)*FACCIATE.length)],{nebbia:0.1,portici:false,seme:i+200});
    X+=(larga+1.5+h(i*41+5)*6)*s;
  }
  // campanile: fusto in pietra chiara, cella campanaria, orologio e cuspide
  {
    const X=0.47*w, larg=5.2*s, alto=30*s;
    x.fillStyle='#e6dfcf'; x.fillRect(X-larg/2,base-alto,larg,alto);
    x.fillStyle='rgba(90,80,70,.18)'; x.fillRect(X+larg*0.18,base-alto,larg*0.32,alto);
    x.fillStyle='#d9cfba'; for(let q=7.5;q<30;q+=7.5) x.fillRect(X-larg/2-0.3*s,base-q*s,larg+0.6*s,0.5*s);
    x.fillStyle='#f6f2e6'; x.beginPath(); x.arc(X,base-26*s,1.4*s,0,Math.PI*2); x.fill();
    x.strokeStyle='#30343a'; x.lineWidth=Math.max(1,0.2*s); x.beginPath(); x.moveTo(X,base-26*s); x.lineTo(X,base-27.1*s); x.moveTo(X,base-26*s); x.lineTo(X+0.8*s,base-26*s); x.stroke();
    x.fillStyle='#e6dfcf'; x.fillRect(X-larg*0.42,base-37*s,larg*0.84,7*s);
    x.fillStyle='#3a3530';
    for(const dx of [-1.1,1.1]){ x.beginPath(); x.moveTo(X+dx*s-0.65*s,base-31*s); x.lineTo(X+dx*s-0.65*s,base-34.5*s); x.arc(X+dx*s,base-34.5*s,0.65*s,Math.PI,0); x.lineTo(X+dx*s+0.65*s,base-31*s); x.fill(); }
    x.fillStyle='#7a9688'; x.beginPath(); x.moveTo(X-larg*0.45,base-37*s); x.lineTo(X,base-44*s); x.lineTo(X+larg*0.45,base-37*s); x.fill();
    x.fillStyle='#5f7a6e'; x.beginPath(); x.moveTo(X,base-44*s); x.lineTo(X+larg*0.45,base-37*s); x.lineTo(X+larg*0.1,base-37*s); x.fill();
    x.strokeStyle='#4a4f52'; x.beginPath(); x.moveTo(X,base-44*s); x.lineTo(X,base-46.5*s); x.moveTo(X-0.8*s,base-45.6*s); x.lineTo(X+0.8*s,base-45.6*s); x.stroke();
  }
  // prima fila sul lungomare: case alte e colorate, vicoli tra un blocco e l'altro
  for(let i=0,X=0.05*w;X<0.95*w;i++){
    const larga=9+h(i*59+1)*13, alta=13+Math.floor(h(i*59+2)*4)*3.1+h(i*59+3)*1.2;
    if(Math.abs(X+larga*s/2-0.47*w)>larga*s/2+5*s) casaLigure(x,X,base,larga,alta,s,FACCIATE[Math.floor(h(i*59+4)*FACCIATE.length)],{seme:i+1});
    X+=(larga+1+h(i*59+5)*2.5)*s;
  }
  // lungomare: muretto, ringhiera, palme e qualche pino alle estremità
  x.fillStyle='#d8cdb5'; x.fillRect(0.03*w,base-1.1*s,0.94*w,1.1*s);
  x.fillStyle='#9fa7a8'; x.fillRect(0.03*w,base-2.1*s,0.94*w,Math.max(1,0.18*s));
  for(let X=0.06*w;X<0.94*w;X+=(24+h(X|0)*14)*s) palma(x,X,base-1*s,s,8+h((X|0)+3)*3,X|0);
  for(const t of [0.015,0.03,0.955,0.975]) pino(x,t*w,base,s,9+h(t*1000|0)*3,t*1000|0);
  x.restore();
}

// D: l'Appennino dietro il paese, due creste nella foschia
function dipingiAppennino(x,[ox,oy,w,hc]){
  const s=hc/ALTEZZE.appennino, base=oy+hc;
  x.save(); x.translate(ox,0); x.beginPath(); x.rect(0,oy,w,hc); x.clip();
  for(const [seme,alto,basso,colore,neb] of [[41,74,36,'#7d9a92',0.45],[57,56,24,'#5f8468',0.24]]){
    const crinale=X=>{
      const t=X/w, bordo=smooth(0,0.1,t)*smooth(0,0.1,1-t);
      return base-(basso+(alto-basso)*profilo(X/210,seme))*bordo*s;
    };
    x.beginPath(); x.moveTo(0,base);
    for(let X=0;X<=w;X+=4) x.lineTo(X,crinale(X));
    x.lineTo(w,base); x.closePath();
    const g=x.createLinearGradient(0,base-alto*s,0,base); g.addColorStop(0,mix(colore,NEBBIA,neb)); g.addColorStop(1,mix(colore,NEBBIA,neb+0.25));
    x.fillStyle=g; x.fill();
    x.save(); x.clip();
    // Velature larghe con bordi sfumati, ritagliate dal crinale. La larghezza,
    // la pendenza e la distanza fra i valloni variano lungo la costa.
    for(let X=0,i=0;X<w;i++){
      const y=crinale(X), dislivello=base-y;
      const ampiezza=(10+16*h(seme+3*i))*s;
      x.save();
      x.translate(X,y+dislivello*0.35);
      x.transform(ampiezza,0,ampiezza*(0.15+0.8*h(seme+3*i+1)),2+dislivello*0.75,0,0);
      const velatura=x.createRadialGradient(0,0,0,0,0,1);
      velatura.addColorStop(0,'rgba(49,77,88,.19)');
      velatura.addColorStop(0.55,'rgba(55,83,91,.08)');
      velatura.addColorStop(1,'rgba(60,86,92,0)');
      x.fillStyle=velatura; x.fillRect(-1,-1,2,2);
      x.restore();
      X+=(13+26*h(seme+3*i+2))*s;
    }
    for(let i=0;i<500;i++){
      const X=h(i*5+seme)*w, y=base-h(i*5+seme+1)*alto*s;
      x.fillStyle=mix(h(i)<0.5?'#4d6f55':'#6e8a6c',NEBBIA,neb+0.1); x.globalAlpha=0.22;
      x.beginPath(); x.ellipse(X,y,(2+h(i+3)*4)*s,(0.8+h(i+4))*s,0,0,Math.PI*2); x.fill();
    }
    x.globalAlpha=1; x.restore();
  }
  x.restore();
}

// B: il promontorio di Portofino con Camogli alla base, nella foschia del largo
function dipingiPortofino(x,[ox,oy,w,hc]){
  const n=NASTRI.portofino, s=w/lunghezzaNastro(n), base=oy+hc;
  x.save(); x.translate(ox,0); x.beginPath(); x.rect(0,oy,w,hc); x.clip();
  const mare=0;
  const quota=X=>{
    const t=X/w;
    // sale da Camogli alla vetta (40%), poi una lunga cresta che scende fino alla punta (88%), nel mare
    const sagoma=t<0.4?Math.pow(smooth(0,0.4,t),0.8)*44:t<0.88?44-30*smooth(0.4,0.88,t):14*(1-smooth(0.88,0.95,t));
    return Math.max(0,sagoma+3*(profilo(X/60,77)-0.5)*smooth(0.02,0.1,t)*(1-smooth(0.9,0.95,t)));
  };
  x.beginPath(); x.moveTo(0,base-mare*s);
  for(let X=0;X<=w;X+=3) x.lineTo(X,base-(mare+quota(X))*s);
  x.lineTo(w,base-mare*s); x.lineTo(w,base); x.lineTo(0,base); x.closePath();
  const g=x.createLinearGradient(0,base-(mare+44)*s,0,base);
  g.addColorStop(0,mix('#4f7a62',NEBBIA,0.42)); g.addColorStop(1,mix('#3f6a55',NEBBIA,0.5));
  x.fillStyle=g; x.fill();
  x.save(); x.clip();
  // pendii in ombra, macchia e falesie sul mare
  for(let i=0;i<420;i++){
    const X=h(i*7+11)*w, q=h(i*7+12)*quota(X);
    x.globalAlpha=0.45; x.fillStyle=mix(h(i)<0.5?'#3c6450':'#5e8466',NEBBIA,0.45);
    x.beginPath(); x.ellipse(X,base-(mare+q)*s,(1.5+h(i+5)*3)*s,(0.6+h(i+6))*s,0,0,Math.PI*2); x.fill();
  }
  x.globalAlpha=1;
  for(let X=0.42*w;X<0.95*w;X+=2){ const a=(1.2+2.6*profilo(X/14,91))*s; x.fillStyle=mix('#b3a593',NEBBIA,0.5); x.fillRect(X,base-mare*s-a,2,a); }
  x.restore();
  // Camogli: case alte e strette sull'acqua, la chiesa con la cupola
  for(let i=0,X=0.01*w;X<0.15*w;i++){
    const larga=2.2+h(i*13+1)*1.6, alta=5+h(i*13+2)*5;
    x.fillStyle=mix(FACCIATE[Math.floor(h(i*13+3)*FACCIATE.length)],NEBBIA,0.38); x.fillRect(X,base-(mare+alta)*s,larga*s,alta*s);
    x.fillStyle=mix('#555b60',NEBBIA,0.45); x.fillRect(X,base-(mare+alta+0.4)*s,larga*s,0.4*s);
    x.fillStyle=mix('#2f3439',NEBBIA,0.5); for(let q=1.5;q<alta-0.8;q+=1.4) x.fillRect(X+larga*s*0.35,base-(mare+q+0.6)*s,Math.max(1,larga*s*0.3),Math.max(1,0.5*s));
    X+=(larga+0.25)*s;
  }
  x.fillStyle=mix('#efe3c8',NEBBIA,0.4); x.fillRect(0.155*w,base-(mare+7)*s,3*s,7*s);
  x.beginPath(); x.arc(0.155*w+1.5*s,base-(mare+7)*s,1.5*s,Math.PI,0); x.fill();
  x.restore();
}

// C: la costa verso Genova, promontori sempre più chiari nella foschia
function dipingiPonente(x,[ox,oy,w,hc]){
  const n=NASTRI.ponente, s=w/lunghezzaNastro(n), base=oy+hc, mare=0;
  x.save(); x.translate(ox,0); x.beginPath(); x.rect(0,oy,w,hc); x.clip();
  for(const [seme,alto,neb,da,a] of [[101,22,0.72,0,0.62],[113,16,0.62,0.18,0.86],[127,12,0.5,0.5,1]]){
    x.beginPath(); x.moveTo(da*w,base-mare*s);
    for(let X=da*w;X<=a*w;X+=3){
      const t=(X/w-da)/(a-da), q=alto*(0.35+0.65*profilo(X/90,seme))*smooth(0,0.25,t)*(1-smooth(0.8,1,t));
      x.lineTo(X,base-(mare+q)*s);
    }
    x.lineTo(a*w,base-mare*s); x.closePath();
    x.fillStyle=mix('#5f8270',NEBBIA,neb); x.fill();
    // paesi sulla riva
    for(let i=0;i<14;i++){ const X=(da+(a-da)*h(seme*3+i))*w; x.fillStyle=mix('#f2e4c6',NEBBIA,neb); x.fillRect(X,base-(mare+0.9+h(i)*1.2)*s,(1.2+h(i+1)*2.5)*s,(0.9+h(i)*1.2)*s); }
  }
  x.restore();
}

function atlanteLontano(sera=false){
  const c=tela(2048,1024), x=pennello(c);
  dipingiPaese(x,CELLE_LONTANE.paese);
  dipingiAppennino(x,CELLE_LONTANE.appennino);
  dipingiPortofino(x,CELLE_LONTANE.portofino);
  dipingiPonente(x,CELLE_LONTANE.ponente);
  dipingiCielo(x,sera);
  for(const [cx,cy,cw,ch] of Object.values(CELLE_LONTANE)){
    const piede=x.getImageData(cx,cy+ch-1,cw,1);
    for(let r=0;r<BORDO_FUGA;r++) x.putImageData(piede,cx,cy+ch+r);
  }
  return c;
}

// Nastro cilindrico visto dall'interno: u lungo l'angolo, v dal piede alla cima; uv già nella cella dell'atlante.
function nastro(n,cella,altezza,segmenti){
  const [a,b,w,hc]=cella, pos=[], uv=[], ind=[];
  for(let i=0;i<=segmenti;i++){
    const t=i/segmenti, ang=(n.da+(n.a-n.da)*t)*Math.PI/180, cx=Math.cos(ang)*n.r, cz=Math.sin(ang)*n.r, u=(a+t*w)/2048;
    pos.push(cx,n.base,cz, cx,n.base+altezza,cz);
    uv.push(u,1-(b+hc)/1024, u,1-b/1024);
    if(i) ind.push(2*i-2,2*i-1,2*i, 2*i-1,2*i+1,2*i);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ind);
  return g;
}

// ---------- atlante vicino (512×512, celle da 128): muri, scogli, ringhiera, facciate, lastre, palme ----------
const CELLE_VICINE={ bianco:[0,0], muro:[1,0], roccia:[2,0], ringhiera:[3,0], facciata:[0,1], lastre:[1,1], palma:[2,1] };
function atlanteVicino(){
  const c=tela(512,512), x=pennello(c);
  const cella=(nome,f)=>{ const [i,j]=CELLE_VICINE[nome]; x.save(); x.translate(i*128,j*128); x.beginPath(); x.rect(0,0,128,128); x.clip(); f(); x.restore(); };
  cella('bianco',()=>{ x.fillStyle='#fff'; x.fillRect(0,0,128,128); for(let i=0;i<300;i++){ x.fillStyle=`rgba(0,0,0,${0.02+h(i)*0.03})`; x.fillRect(h(i*2+1)*128,h(i*2+2)*128,2,2); } });
  cella('muro',()=>{
    x.fillStyle='#d9cfb8'; x.fillRect(0,0,128,128);
    for(let r=0;r<8;r++) for(let k=0;k<4;k++){
      const X=k*32+(r%2)*16, Y=r*16;
      x.fillStyle=['#d3c7ad','#ddd3bd','#cbbfa4','#e2d8c3'][Math.floor(h(r*9+k)*4)]; x.fillRect(X+1,Y+1,30,14); if(X+32>128) x.fillRect(X+1-128,Y+1,30,14);
    }
    x.fillStyle='rgba(70,60,45,.18)'; for(let r=0;r<=8;r++) x.fillRect(0,r*16,128,1.5);
  });
  cella('roccia',()=>{
    x.fillStyle='#8c8476'; x.fillRect(0,0,128,128);
    for(let i=0;i<220;i++){ x.fillStyle=['#7a7366','#9d9585','#6c665b','#a89f8e','#857d6f'][Math.floor(h(i*3+1)*5)]; x.beginPath(); x.ellipse(h(i*3+2)*128,h(i*3+3)*128,3+h(i)*9,2+h(i+9)*5,h(i+5)*3,0,Math.PI*2); x.fill(); }
    x.strokeStyle='rgba(40,36,30,.35)'; x.lineWidth=1.2; for(let i=0;i<14;i++){ x.beginPath(); x.moveTo(h(i*5)*128,h(i*5+1)*128); x.lineTo(h(i*5+2)*128,h(i*5+3)*128); x.stroke(); }
  });
  cella('ringhiera',()=>{
    x.clearRect(0,0,128,128);
    x.fillStyle='#eef2f2'; x.fillRect(0,4,128,9); x.fillRect(0,62,128,6); x.fillRect(0,116,128,6);
    x.fillRect(0,4,10,124); x.fillRect(64,13,5,103);
    x.fillStyle='#9fb1b6'; x.fillRect(0,11,128,2); x.fillRect(8,4,2,124);
  });
  cella('facciata',()=>{
    x.fillStyle='#ffffff'; x.fillRect(0,0,128,128);
    x.fillStyle='#f3eee4'; x.fillRect(0,0,128,10);
    x.fillStyle='#e9e3d6'; x.fillRect(40,28,48,74);
    x.fillStyle='#39414a'; x.fillRect(46,34,36,62);
    x.fillStyle='#56806a'; x.fillRect(24,34,18,62); x.fillRect(86,34,18,62);
    x.fillStyle='rgba(0,0,0,.18)'; for(let y=36;y<96;y+=5){ x.fillRect(24,y,18,1.5); x.fillRect(86,y,18,1.5); }
    x.fillStyle='#d8d1c2'; x.fillRect(36,100,56,5);
  });
  cella('lastre',()=>{
    x.fillStyle='#cfc6b6'; x.fillRect(0,0,128,128);
    for(let r=0;r<4;r++) for(let k=0;k<4;k++){ x.fillStyle=['#c7bead','#d6cebf','#cbc2b1'][Math.floor(h(r*7+k*3)*3)]; x.fillRect(k*32+1,r*32+1,30,30); }
  });
  cella('palma',()=>{
    x.clearRect(0,0,128,128);
    for(let i=0;i<11;i++){
      const a=-Math.PI+i*(Math.PI/10), l=48+h(i)*14;
      const dx=Math.cos(a)*l, punta=52+Math.sin(a)*l*0.4+26;
      const ctrlX=64+dx*0.6, ctrlY=38+Math.sin(a)*l*0.6;
      x.strokeStyle='#596c48'; x.lineWidth=1.6;
      x.beginPath(); x.moveTo(64,52); x.quadraticCurveTo(ctrlX,ctrlY,64+dx,punta); x.stroke();
      // Foglioline pendenti lungo la nervatura. Punte triangolari restano
      // leggibili nelle viste ravvicinate, la mipmap le unisce a distanza.
      for(let f=1;f<=16;f++){
        const t=f/17, t0=1-t, X=t0*t0*64+2*t0*t*ctrlX+t*t*(64+dx);
        const Y=t0*t0*52+2*t0*t*ctrlY+t*t*punta, lung=3+Math.sin(t*Math.PI)*9;
        x.fillStyle=(i+f)%3?'#437448':'#71925c';
        x.beginPath(); x.moveTo(X,Y-1.6);
        x.quadraticCurveTo(X+dx*0.06,Y+lung*0.3,X+dx*0.10,Y+lung);
        x.lineTo(X-1.3,Y+1.4); x.fill();
      }
    }
  });
  return c;
}

// Un pezzo dell'oggetto vicino: geometria trasformata, colore per vertice e cella (ripetuta ogni "passo" metri).
export function preparaPezzi(celle=CELLE_VICINE){
  const pezzi=[];
  function pezzo(g,cella,colore,{x=0,y=0,z=0,rx=0,ry=0,rz=0,su=1,sv=1}={}){
    if(g.index){ const n=g.toNonIndexed(); g.dispose(); g=n; }
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(1,1,1)));
    const [i,j]=celle[cella], c=new THREE.Color(colore), n=g.attributes.position.count;
    const uv=g.attributes.uv, col=new Float32Array(n*3), rett=new Float32Array(n*4);
    for(let k=0;k<n;k++){
      uv.setXY(k,uv.getX(k)*su,uv.getY(k)*sv);
      col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b;
      rett[k*4]=(i*128+2)/512; rett[k*4+1]=1-(j*128+126)/512; rett[k*4+2]=124/512; rett[k*4+3]=124/512;
    }
    g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setAttribute('aRettangolo',new THREE.BufferAttribute(rett,4));
    pezzi.push(g); return g;
  }
  return {pezzi,pezzo};
}

function scoglio(raggio,seme){
  const g=new THREE.IcosahedronGeometry(raggio,0), p=g.attributes.position;
  // stessi vertici condivisi tra le facce: deformazione per posizione, nessuna fessura
  for(let k=0;k<p.count;k++){
    const vx=p.getX(k),vy=p.getY(k),vz=p.getZ(k), f=0.72+0.5*h(Math.round(vx*97)*31+Math.round(vy*89)*17+Math.round(vz*83)+seme);
    p.setXYZ(k,vx*f*1.25,vy*f*0.7,vz*f);
  }
  g.computeVertexNormals();
  return g;
}

// Pezzi vicini: muri sul mare, scogli, ringhiera, pali dei fari sul lato del mare, lungomare, palme, case, barche.
function oggettiVicini(PX,PZ){
  const {pezzi,pezzo}=preparaPezzi(), M=DINTORNI.mare, bx=PX+7.3, bz=PZ+7.3;
  const {r:R}=NASTRI.paese, xRiva=Math.sqrt(R*R-bz*bz);
  // muri: tre lati della vasca sul mare e la riva del paese, dal bordo (0) fino sotto il pelo del mare
  const altoMuro=-M+0.6, yMuro=-altoMuro/2;
  for(const s of [-1,1]){
    pezzo(new THREE.PlaneGeometry(bz*2,altoMuro),'muro','#ffffff',{x:s*bx,y:yMuro,z:0,ry:s*Math.PI/2,su:bz*2/4,sv:altoMuro/2});
    pezzo(new THREE.PlaneGeometry(xRiva-bx,altoMuro+0.3),'muro','#efe7d6',{x:s*(bx+xRiva)/2,y:yMuro+0.15,z:-bz,su:(xRiva-bx)/4,sv:(altoMuro+0.3)/2});
  }
  pezzo(new THREE.PlaneGeometry(bx*2,altoMuro),'muro','#ffffff',{x:0,y:yMuro,z:bz,su:bx*2/4,sv:altoMuro/2});
  // scogli ai piedi dei muri
  const posti=[[-bx-1.2,-10],[-bx-1.6,2],[-bx-1.1,13],[bx+1.3,-6],[bx+1.5,8],[bx+1.0,16.5],[-15,bz+1.4],[-3,bz+1.7],[9,bz+1.3],[19,bz+1.2],
    [-bx-2.2,bz+1.8],[bx+2.0,bz+2.0],[-34,-bz+1.6],[-55,-bz+1.4],[38,-bz+1.5],[63,-bz+1.8]];
  posti.forEach(([px,pz],k)=>{
    const r=1.3+h(k*7+3)*1.1;
    pezzo(scoglio(r,k*101),'roccia',['#b9b2a3','#a8a090','#c4bcaa'][k%3],{x:px,y:M+0.15+h(k)*0.3,z:pz,ry:h(k*5)*6,su:r/1.5,sv:r/1.5});
  });
  // ringhiera sul bordo, sui tre lati del mare (sagoma ritagliata: si vede il mare attraverso)
  for(const s of [-1,1]) pezzo(new THREE.PlaneGeometry(bz*2-0.4,1.0),'ringhiera','#ffffff',{x:s*(bx-0.05),y:0.8,z:0,ry:s*Math.PI/2,su:(bz*2-0.4)/1.6});
  pezzo(new THREE.PlaneGeometry(bx*2-0.4,1.0),'ringhiera','#ffffff',{x:0,y:0.8,z:bz-0.05,su:(bx*2-0.4)/1.6});
  // due pali dei fari sugli angoli verso il mare, con le lampade rivolte alla vasca
  for(const s of [-1,1]){
    const px=s*(bx-0.9), pz=bz-0.9, d=Math.hypot(px,pz), verso=Math.atan2(-px,-pz);
    pezzo(new THREE.CylinderGeometry(0.16,0.24,15,6,1,true),'bianco','#c9d0d3',{x:px,y:0.3+7.5,z:pz});
    pezzo(new THREE.BoxGeometry(2.2,1.1,0.25),'bianco','#5b6770',{x:px,y:15.6,z:pz,ry:verso,rx:0.35});
    pezzo(new THREE.PlaneGeometry(1.9,0.85),'bianco','#fffbe8',{x:px-px/d*0.15,y:15.55,z:pz-pz/d*0.15,ry:verso,rx:0.35});
  }
  // lungomare in lastre sulla riva, ai lati della tribuna; palme e case sulla punta del paese
  const riva=new THREE.Shape(); riva.moveTo(-xRiva,bz);
  for(let i=1;i<24;i++){ const a=(NASTRI.paese.da+(NASTRI.paese.a-NASTRI.paese.da)*i/24)*Math.PI/180; riva.lineTo(Math.cos(a)*R,-Math.sin(a)*R); }
  riva.lineTo(xRiva,bz); riva.closePath();
  const terra=new THREE.ShapeGeometry(riva); terra.rotateX(-Math.PI/2);
  pezzo(terra,'lastre','#e9e2d3',{y:0.3,su:1/4,sv:1/4});
  for(const [px,pz,alta] of [[-28,-23,9],[-39,-24,10.5],[-51,-23.5,9.5],[31,-23,10],[44,-24,9],[57,-23.6,10.5]]){
    pezzo(new THREE.CylinderGeometry(0.17,0.25,alta,5,1,true),'bianco','#8c6f50',{x:px,y:0.3+alta/2,z:pz,rz:0.05*Math.sign(px)});
    for(const r of [0,Math.PI/2]) pezzo(new THREE.PlaneGeometry(5.2,5.2),'palma','#ffffff',{x:px+0.25*Math.sign(px),y:0.3+alta+0.4,z:pz,ry:r+0.4});
  }
  [[-72,-34,14,9,15,'#e3b04f'],[-90,-46,12,10,18,'#e8a99a'],[70,-36,13,9,14,'#f1dcae'],[92,-44,15,10,19,'#dc8a4f']].forEach(([px,pz,larg,prof,alta,col])=>{
    const g=new THREE.BoxGeometry(larg,alta,prof), idx=Array.from(g.index.array); idx.splice(18,6); g.setIndex(idx);
    pezzo(g,'facciata',col,{x:px,y:0.3+alta/2,z:pz,su:larg/3.2,sv:alta/3.1});
    pezzo(new THREE.PlaneGeometry(larg+0.4,prof+0.4),'bianco','#6b6f74',{x:px,y:0.3+alta+0.02,z:pz,rx:-Math.PI/2});
  });
  // barche al largo: scafi bianchi, qualche vela
  [[-70,95,0.4,true],[45,130,-0.8,true],[118,60,1.1,false],[-135,40,2.2,false],[10,190,0.2,true]].forEach(([px,pz,ry,vela],k)=>{
    const scafo=new THREE.CylinderGeometry(0.01,1.1,5+k%2*2,4,1,false); scafo.rotateZ(Math.PI/2); scafo.scale(1,0.45,0.55);
    pezzo(scafo,'bianco',k%2?'#ffffff':'#e9eef2',{x:px,y:M+0.35,z:pz,ry});
    if(vela){
      const v=new THREE.BufferGeometry();
      v.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, 0,7,0, 2.6,0,0],3)); v.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,0],2)); v.computeVertexNormals();
      pezzo(v,'bianco','#fbfbf6',{x:px,y:M+0.8,z:pz,ry:ry+Math.PI/2});
    }else pezzo(new THREE.BoxGeometry(2,1,1.2),'bianco','#dfe6ea',{x:px,y:M+1.0,z:pz,ry});
  });
  return pezzi;
}

// Un solo materiale per le quattro parti (attributo aTipo), così i dintorni costano una chiamata sola, quella che prima usava lo
// sfondo di Three.js: 0 vicino (illuminato come prima con Lambert, atlante 512 ripetuto dentro la cella con textureGrad, che evita le
// righe dei mipmap ai bordi delle tessere); 1 lontano (dipinto: niente luci, nebbia e toni, la foschia è già nei colori); 2 mare (onde
// con normali analitiche, turchese vicino agli scogli, riflesso del cielo radente; la nebbia lo sfuma all'orizzonte); 3 cielo (un triangolo
// a tutto schermo sul piano lontano, come lo sfondo che sostituisce: panorama dipinto nella fascia libera dell’atlante lontano).
export const TIPI_DINTORNI=Object.freeze({vicino:0,lontano:1,mare:2,cielo:3,torreVicina:4,torreDipinta:5,condottoVicino:6,condottoDipinto:7});
const COLORE_MARE=0x17557f;
function materialeDintorni({lontano,vicino},tempo,PX,PZ,sera=false,sala=false){
  const bx=PX+7.3, bz=PZ+7.3, R=NASTRI.paese.r;
  const m=new THREE.MeshPhongMaterial({map:lontano,vertexColors:true,side:THREE.DoubleSide,specular:0x88aabb,shininess:80});
  // v1.47, «Di sera»: paese e monti in controluce (più caldi in basso, dove arrivano i lampioni) e mare scuro che riflette il
  // tramonto. Solo con SERA definito: di giorno il programma è quello di prima.
  if(sera) m.defines={SERA:''};
  // v1.47, impianti al chiuso o con le tribune intorno: pareti, soffitto e gradoni hanno la faccia verso la vasca. Quando una camera
  // lontana (visuale Arena o Porta, tablet) li guarda dal di fuori, spariscono come in uno spaccato e la vasca resta in vista.
  // Con il soffitto basso (palazzetto) anche travi e lampade appese spariscono quando la camera sale sopra il tetto.
  if(sala) m.defines={SALA:'',...(sala.mareAperto?{MARE_APERTO:''}:{}),...(sala.tetto?{TETTO_SALA:sala.tetto.toFixed(1)}:{})};
  if(sala?.campoLibero) m.defines.CAMPO_LIBERO='';
  m.userData.mappaVicina=vicino;
  m.onBeforeCompile=sh=>{
    sh.uniforms.uTempo=tempo; sh.uniforms.mappaVicina={value:vicino};
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>',`#include <common>
      attribute vec4 aRettangolo; attribute float aTipo;
      varying vec4 vRettangolo; flat varying int vTipo; varying vec3 vDintorni;`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nint tipoDintorni=int(aTipo+0.5); vTipo=tipoDintorni; vRettangolo=aRettangolo;')
      .replace('#include <project_vertex>',`#include <project_vertex>
      vDintorni=(modelMatrix*vec4(transformed,1.0)).xyz;
      #ifdef SALA
      // Le torri dei tuffi sono oltre la linea di fondo ovest. Se la camera
      // dietro porta guarda in campo, anche le pedane escono dallo spaccato.
      if(tipoDintorni==${TIPI_DINTORNI.torreVicina} || tipoDintorni==${TIPI_DINTORNI.torreDipinta}){
        vTipo=tipoDintorni-${TIPI_DINTORNI.torreVicina};
        if(cameraPosition.x<-${PX.toFixed(2)} && viewMatrix[0][2]<-0.25)
          gl_Position=vec4(2.0,2.0,2.0,1.0);
      }
      #ifdef TETTO_SALA
      // I condotti longitudinali sono sospesi ai due lati. Il condotto
      // del lato camera resta fuori anche ai margini del campo TV.
      if(tipoDintorni==${TIPI_DINTORNI.condottoVicino} || tipoDintorni==${TIPI_DINTORNI.condottoDipinto}){
        vTipo=tipoDintorni-${TIPI_DINTORNI.condottoVicino};
        float lato=sign(vDintorni.z);
        if(cameraPosition.y>TETTO_SALA-4.0 && cameraPosition.z*lato>${PZ.toFixed(2)} && viewMatrix[2][2]*lato>0.25)
          gl_Position=vec4(2.0,2.0,2.0,1.0);
      }
      #endif
      #endif
      if(tipoDintorni==3){
        // cielo: un triangolo che copre lo schermo sul piano lontano (profondità 1, dove nessun altro ha disegnato), con la
        // direzione del raggio di vista ricostruita dalla camera
        gl_Position=vec4(position.xy,1.0,1.0);
        vec4 raggio=inverse(projectionMatrix)*gl_Position;
        vDintorni=transpose(mat3(viewMatrix))*(raggio.xyz/raggio.w);
      }`);
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>',`#include <common>
      uniform float uTempo; uniform sampler2D mappaVicina;
      varying vec4 vRettangolo; flat varying int vTipo; varying vec3 vDintorni;
      #ifdef MARE_APERTO
      ${shaderSegniCampo}
      #endif`)
      .replace('#include <map_fragment>',`
      vec2 dxDintorni=dFdx(vMapUv), dyDintorni=dFdy(vMapUv);
      vec4 sampledDiffuseColor=vec4(1.0);
      #ifdef SALA
      if(vTipo<2&&!gl_FrontFacing) discard;
      #endif
      #ifdef TETTO_SALA
      if(vTipo<2&&cameraPosition.y>TETTO_SALA&&vDintorni.y>TETTO_SALA-2.0) discard;
      #endif
      #ifdef CAMPO_LIBERO
      // I condotti e le costole della volta possono attraversare la linea di
      // vista anche con la camera ancora sotto il tetto. Prolunghiamo il raggio
      // fino al pelo dell'acqua e apriamo lo spaccato dove coprirebbe il campo.
      float dislivello=cameraPosition.y-vDintorni.y;
      if(vTipo<2 && vDintorni.y>0.4 && dislivello>0.0){
        vec2 impatto=vDintorni.xz*cameraPosition.y-cameraPosition.xz*vDintorni.y;
        if(all(lessThan(abs(impatto),vec2(${(PX+1.5).toFixed(2)},${(PZ+1.5).toFixed(2)})*dislivello))) discard;
      }
      #endif
      if(vTipo==0){
        sampledDiffuseColor=textureGrad(mappaVicina,vRettangolo.xy+fract(vMapUv)*vRettangolo.zw,dxDintorni*vRettangolo.zw,dyDintorni*vRettangolo.zw);
        if(sampledDiffuseColor.a<0.4) discard;
        // La linea di bagnato segue la quota reale del mare. Lati, lastre
        // alte e ringhiere restano asciutti indipendentemente da UV e scala.
        float asciutto=smoothstep(${DINTORNI.mare.toFixed(1)},${(DINTORNI.mare+0.82).toFixed(2)},vDintorni.y);
        sampledDiffuseColor.rgb*=mix(vec3(0.52,0.63,0.64),vec3(1.0),asciutto);
        #ifdef MARE_APERTO
        // La banchina in legno sostituisce la cimasa in pietra al Poetto.
        float sulPontile=abs(vDintorni.z)-${PZ.toFixed(2)};
        float margine=max(fwidth(sulPontile),0.0001);
        float bordoLegno=(1.0-smoothstep(0.48-0.5*margine,0.48+0.5*margine,sulPontile))
          *step(0.09,sulPontile)*step(0.12,vDintorni.y)*step(vDintorni.y,0.315);
        float pixelSegno=max(fwidth(vDintorni.x),0.0001);
        sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,
          dipingiSegniCampo(sampledDiffuseColor.rgb,sampledDiffuseColor.r,vDintorni.x,pixelSegno),bordoLegno);
        #endif
      }else if(vTipo==1){
        sampledDiffuseColor=textureGrad(map,vMapUv,dxDintorni,dyDintorni);
        if(sampledDiffuseColor.a<0.5) discard;
        #ifdef SERA
        float lampioni=1.0-smoothstep(0.3,24.0,vDintorni.y);
        sampledDiffuseColor.rgb*=mix(vec3(0.27,0.28,0.44),vec3(0.66,0.50,0.40),lampioni*0.55);
        #endif
      }
      #ifdef SERA
      if(vTipo==2) diffuseColor.rgb*=vec3(0.30,0.32,0.50);
      #endif
      diffuseColor*=sampledDiffuseColor;`)
      .replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nif(vTipo!=2) specularStrength=0.0;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 nMare=vec3(0.0,1.0,0.0);
      if(vTipo==2){
        vec2 pm=vDintorni.xz; float tm=uTempo;
        vec2 d1=vec2(0.8,0.6), d2=vec2(-0.47,0.88), d3=vec2(0.17,-0.985), d4=vec2(-0.92,-0.39);
        vec2 gm=d1*cos(dot(d1,pm)*0.31+tm*0.9)*0.55+d2*cos(dot(d2,pm)*0.53+tm*1.3)*0.38+d3*cos(dot(d3,pm)*0.97+tm*1.8)*0.24+d4*cos(dot(d4,pm)*1.71+tm*2.4)*0.13;
        float lontananza=length(vDintorni-cameraPosition);
        float ampiezza=0.16/(1.0+lontananza*0.018);
        nMare=normalize(vec3(-gm.x*ampiezza,1.0,-gm.y*ampiezza));
        normal=normalize((viewMatrix*vec4(nMare,0.0)).xyz);
        vec2 bordo=max(abs(pm)-vec2(${bx.toFixed(2)},${bz.toFixed(2)}),0.0);
        float costa=min(length(bordo),pm.y>-${bz.toFixed(2)}?pm.y+${bz.toFixed(2)}:max(length(pm)-${R.toFixed(1)},0.0));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.03,0.24,0.27),exp(-costa/7.0)*0.75);
      }`)
      // luci solo per vicino e mare: lontano e cielo hanno già il loro colore
      .replace('#include <lights_fragment_begin>','if(vTipo==0||vTipo==2){\n#include <lights_fragment_begin>')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n}')
      .replace('#include <opaque_fragment>',`
      if(vTipo==2){
        vec3 versoCamera=normalize(cameraPosition-vDintorni);
        float incidenza=clamp(dot(versoCamera,nMare),0.0,1.0);
        float fresnelMare=pow(1.0-incidenza,5.0);
        vec3 cieloRiflesso=mix(vec3(0.72,0.84,0.88),vec3(0.25,0.51,0.71),incidenza);
        #ifdef SERA
        cieloRiflesso=mix(vec3(0.93,0.58,0.42),vec3(0.10,0.13,0.32),incidenza);
        #endif
        outgoingLight=mix(outgoingLight,cieloRiflesso,fresnelMare*0.78);
        #ifdef MARE_APERTO
        // Nel golfo il riflesso radente conserva il blu del mare aperto. Il
        // colore per vertice diventa più chiaro entrando nella fascia della riva.
        float secca=smoothstep(.22,.50,vColor.g);
        float varco=dot(nMare.xz,vec2(.65,.48));
        vec3 golfo=mix(vec3(.016,.16,.29),vec3(.06,.46,.49),secca);
        outgoingLight=mix(golfo*(1.+varco*.85),cieloRiflesso,.12*fresnelMare);
        #endif
      }else if(vTipo==1) outgoingLight=diffuseColor.rgb;
      else if(vTipo==3){
        vec3 dir=normalize(vDintorni);
        float azimut=atan(dir.z,dir.x)*RECIPROCAL_PI2+0.5;
        float elevazione=asin(clamp(dir.y,-1.0,1.0))*2.0*RECIPROCAL_PI;
        float vCielo=clamp(0.1+0.9*elevazione,0.0,1.0);
        outgoingLight=textureLod(map,vec2((0.5+2047.0*azimut)/2048.0,
          (0.5+${(ALTEZZA_CIELO-1).toFixed(1)}*vCielo)/1024.0),0.0).rgb;
      }
      #include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>','vec3 coloreDipinto=gl_FragColor.rgb;\n#include <tonemapping_fragment>\nif(vTipo==1||vTipo==3) gl_FragColor.rgb=coloreDipinto;')
      .replace('#include <fog_fragment>','vec3 coloreSenzaNebbia=gl_FragColor.rgb;\n#include <fog_fragment>\nif(vTipo==1||vTipo==3) gl_FragColor.rgb=coloreSenzaNebbia;');
  };
  m.customProgramCacheKey=()=>`dintorni-v125-${bx}-${bz}${sera?'-sera':''}${sala?'-sala':''}${sala?.tetto?'-'+sala.tetto:''}${sala?.mareAperto?'-golfo':''}${sala?.campoLibero?'-campo':''}`;
  return m;
}

// Cielo: un solo triangolo in coordinate dello schermo (da -1 a 3) che copre tutta la vista, come lo sfondo di Three.js.
export function triangoloCielo(){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0, 2,0, 0,2],2));
  return g;
}

// Prepara una parte per l'unione: triangoli separati, stesse voci per tutti (colore, cella, tipo).
export function parte(g,tipo,colore=0xffffff){
  if(g.index){ const n=g.toNonIndexed(); g.dispose(); g=n; }
  const n=g.attributes.position.count, c=new THREE.Color(colore);
  if(!g.attributes.normal){ const nn=new Float32Array(n*3); for(let k=0;k<n;k++) nn[k*3+1]=1; g.setAttribute('normal',new THREE.BufferAttribute(nn,3)); }
  if(!g.attributes.color){ const col=new Float32Array(n*3); for(let k=0;k<n;k++){ col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b; } g.setAttribute('color',new THREE.BufferAttribute(col,3)); }
  if(!g.attributes.aRettangolo){ const r=new Float32Array(n*4); for(let k=0;k<n;k++){ r[k*4+2]=1; r[k*4+3]=1; } g.setAttribute('aRettangolo',new THREE.BufferAttribute(r,4)); }
  g.setAttribute('aTipo',new THREE.BufferAttribute(new Float32Array(n).fill(tipo),1));
  g.clearGroups();
  return g;
}

// Superficie del mare: un disco senza la punta della vasca e senza la riva del paese.
function geometriaMare(PX,PZ){
  const bx=PX+7.3, bz=PZ+7.3, R=NASTRI.paese.r, xRiva=Math.sqrt(R*R-bz*bz);
  const fuori=new THREE.Shape(); fuori.absarc(0,0,DINTORNI.raggioMare,0,Math.PI*2,false);
  // forma in (x, -z): ShapeGeometry sta nel piano xy e rotateX(-90°) porta y in -z
  const buco=new THREE.Path();
  buco.moveTo(-xRiva,bz); buco.lineTo(-bx,bz); buco.lineTo(-bx,-bz); buco.lineTo(bx,-bz); buco.lineTo(bx,bz); buco.lineTo(xRiva,bz);
  for(let i=1;i<24;i++){ const a=(NASTRI.paese.a+(NASTRI.paese.da-NASTRI.paese.a)*i/24)*Math.PI/180; buco.lineTo(Math.cos(a)*R,-Math.sin(a)*R); }
  fuori.holes.push(buco);
  const g=new THREE.ShapeGeometry(fuori,64); g.rotateX(-Math.PI/2); g.translate(0,DINTORNI.mare,0);
  return g;
}

export function creaDintorni(scene,PX,PZ,tempo,{sera=false}={}){
  const T=TIPI_DINTORNI, parti=[
    ...oggettiVicini(PX,PZ).map(g=>parte(g,T.vicino)),
    ...['appennino','paese','portofino','ponente'].map(k=>parte(nastro(NASTRI[k],CELLE_LONTANE[k],ALTEZZE[k],k==='appennino'||k==='paese'?40:16),T.lontano)),
    parte(geometriaMare(PX,PZ),T.mare,COLORE_MARE),
    parte(triangoloCielo(),T.cielo),
  ];
  const geometria=mergeGeometries(parti); parti.forEach(g=>g.dispose());
  const dintorni=new THREE.Mesh(geometria,materialeDintorni({lontano:texture(atlanteLontano(sera)),vicino:texture(atlanteVicino())},tempo,PX,PZ,sera));
  dintorni.name=sera?'Dintorni — sul mare di sera: cielo al tramonto, mare, scogli, paese e costa'
    :'Dintorni — Punta Sant’Anna (Recco): cielo, mare, scogli, paese e costa';
  // dopo gli altri oggetti opachi: dove la tribuna o i corpi coprono cielo e mare, la scheda grafica li scarta prima di colorarli
  dintorni.renderOrder=3;
  scene.add(dintorni);
  return dintorni;
}

// v1.47: gli altri impianti (grafica/impianti-sale.js) riusano lo stesso materiale e le stesse quattro parti, con atlanti propri:
// un solo oggetto e una sola chiamata come i dintorni del mare, quindi i limiti del telefono restano quelli di prima.
export function creaDintorniDa(scene,PX,PZ,tempo,{parti,lontano,vicino,nome,tetto=0,mareAperto=false,campoLibero=false}){
  const geometria=mergeGeometries(parti); parti.forEach(g=>g.dispose());
  const dintorni=new THREE.Mesh(geometria,materialeDintorni({lontano:texture(lontano),vicino:texture(vicino)},tempo,PX,PZ,false,{tetto,mareAperto,campoLibero}));
  dintorni.name=nome; dintorni.renderOrder=3;
  scene.add(dintorni);
  return dintorni;
}
export { tela, pennello, h as hashDintorni };
