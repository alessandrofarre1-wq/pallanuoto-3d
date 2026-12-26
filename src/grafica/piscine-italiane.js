// Sagome, coperture e materiali degli impianti. Le quote sono in metri di scena.
// Le fonti e le parti interpretate sono in docs/verifiche/piscine-italiane.md.
import * as THREE from 'three';
import { creaDintorniDa, dipingiCielo, hashDintorni as rumore, parte, pennello, tela, TIPI_DINTORNI } from './dintorni.js';
import { atlanteVicino, costruttore, finestre, folla, intonaco, lamiera, pavimento, piastrelle, quad, scatola } from './impianti-sale.js';
import { nomeImpianto } from '../dati/impianti.js';

const CELLE={ pietra:[0,0], ceramica:[1,0], metallo:[2,0], legno:[3,0] };
const VETRI=[2,2,2044,188], TRIBUNA=[2,200,2044,144], FACCIATA=[2,354,2044,216], SFONDO=[2,582,2044,258];
const SOFFITTO=[2,843,2044,16];
const PIETRA=0xe0dace, ACCIAIO=0x9caab0, LEGNO=0xbc916d;
const distanza=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

function pannello(c,a,b,d,e,colore,cella='pietra'){
  c.muro(quad(a,b,d,e),cella,colore,2,2,distanza(a,b),distanza(b,d));
}
function solido(c,x,y,z,w,h,d,colore,cella='pietra'){
  scatola(c,w,h,d,x,y,z,cella,colore,2);
}
// Trave a sezione rettangolare fra due nodi; la normale resta coerente su tutta la sezione.
function trave(c,a,b,spessore,larghezza,colore,cella='metallo'){
  const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b), direzione=q.clone().sub(p);
  const g=new THREE.BoxGeometry(spessore,direzione.length(),larghezza);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direzione.normalize()));
  g.translate(...p.lerp(q,.5).toArray()); c.muro(g,cella,colore,2,2,larghezza,distanza(a,b));
}
function parete(c,x1,z1,x2,z2,y1,y2,zona){
  c.dipinto(quad([x1,y1,z1],[x2,y1,z2],[x2,y2,z2],[x1,y2,z1]),zona);
}
function gradinata(c,a,b,d,e){ c.dipinto(quad(a,b,d,e),TRIBUNA); }
function piano(c,y,xa,xb,za,zb,colore,cella='pietra'){
  pannello(c,[xa,y,za],[xb,y,za],[xb,y,zb],[xa,y,zb],colore,cella);
}
function murature(c,X,Z,quota,colore){
  for(const z of [-Z,Z]) pannello(c,[-X,0,z],[X,0,z],[X,quota,z],[-X,quota,z],colore);
  for(const x of [-X,X]) pannello(c,[x,0,-Z],[x,0,Z],[x,quota,Z],[x,quota,-Z],colore);
}
function sala(c,X,Z,quota,colore){
  pavimento(c,c.PX,c.PZ,[X,-Z,Z],'ceramica',PIETRA,2);
  murature(c,X,Z,quota,colore);
}
function torreTuffi(c,x,z,colore){
  solido(c,x,5,z,1.3,10,1.85,colore);
  for(const [h,l,dx] of [[3,4,0],[5,4.6,-.4],[7.5,4.1,.4],[10,4.8,0]]){
    solido(c,x+dx,h,z+l*.33,2.1,.32,l,colore);
    for(const s of [-1,1]) {
      trave(c,[x+dx+s*.91,h+.2,z-.3],[x+dx+s*.91,h+1.02,z-.3],.08,.08,ACCIAIO);
      trave(c,[x+dx+s*.91,h+.98,z-.35],[x+dx+s*.91,h+.98,z+1.0],.09,.09,ACCIAIO);
    }
  }
}

function foro(c){
  sala(c,30,27,13.2,0xe9decd);
  for(const z of [-26.94,26.94]){
    parete(c,-29,z,29,z,4.8,9.3,FACCIATA);
    parete(c,-29,z,29,z,9.55,12.65,VETRI);
    for(const y of [4.65,9.45,12.9]) solido(c,0,y,z,60,.18,.34,0xd1bb93);
  }
  for(const x of [-29.93,29.93]){
    parete(c,x,-25,x,25,7.3,12.65,FACCIATA);
    for(const z of [-8,8]) parete(c,x,z-1.0,x,z+1.0,.38,3.8,VETRI);
  }
  // Torre del Palazzo delle Terme: due spalle chiare e una scala tra le pedane.
  for(const z of [-1.52,1.52]) {
    trave(c,[-24,.35,z*1.35],[-24,10.2,z],.41,.4,0xe3dcca);
    trave(c,[-24.95,.35,z*1.35],[-24.95,10.2,z],.3,.33,0xd1cabc);
  }
  for(const y of [5.0,9.45]){
    solido(c,-23.8,y,0,3.1,.30,3.25,0xe4ddca);
    for(const z of [-1.5,1.5]) trave(c,[-25,y+1,z],[-22.4,y+1,z],.1,.08,ACCIAIO);
  }
  for(const z of [-.35,.35]) solido(c,-24.6,5.1,z,.1,9.6,.12,0x646862);
  for(let y=.8;y<9.5;y+=.38) solido(c,-24.57,y,0,.1,.07,.8,0x737670);
  c.dipinto(quad([-30,13.25,-27],[30,13.25,-27],[30,13.25,27],[-30,13.25,27]),SOFFITTO);
  for(let x=-25;x<=25;x+=10){
    solido(c,x,13.1,0,.17,.18,54,0xd7d1c0);
    for(const z of [-26.6,26.6]) solido(c,x,7,z,.35,12.3,.28,0xe8dfce);
  }
  return 13;
}
function stadioRoma(c){
  pavimento(c,c.PX,c.PZ,[38,-38,37],'ceramica',PIETRA,2);
  for(const s of [-1,1]){
    gradinata(c,[-32,.37,s*25],[32,.37,s*25],[32,8.4,s*37],[-32,8.4,s*37]);
    for(let x=-24;x<=24;x+=12)
      pannello(c,[x-.64,.39,s*25],[x+.64,.39,s*25],[x+.64,8.44,s*37],[x-.64,8.44,s*37],0xdad7ce);
  }
  for(let x=-30;x<=30;x+=10){
    trave(c,[x,.4,-36],[x,12.4,-35.7],.28,.32,ACCIAIO);
    trave(c,[x,10.4,-36],[x,12.1,-28.3],.28,.22,ACCIAIO);
  }
  // Aggetto bianco sopra una sola tribuna. Fascia frontale visibile anche dalla camera in quota.
  pannello(c,[-33,12.45,-38],[33,12.45,-38],[33,12.06,-27.5],[-33,12.06,-27.5],0xf2eee6);
  solido(c,0,12.15,-27.5,66,.3,.28,0xe5e3db);
  for(const x of [-33,33]) for(const z of [-31,31]){
    trave(c,[x,.3,z],[x,18,z],.41,.4,ACCIAIO);
    solido(c,x,18,z,3.8,.78,.41,0x697980);
  }
  // La vasca dei tuffi accanto al palazzo del Foro.
  piano(c,.34,-50,-38,-27,-7,0x55bbcc);
  torreTuffi(c,-43,-26,0xd5cfc0);
  sfondoPanoramico(c,-69,95,16);
  return 0;
}
function bianchi(c){
  sala(c,31,27.7,12.7,0xe7dcb6);
  for(const z of [-27.64,27.64]){
    parete(c,-30,z,30,z,5.6,10.9,FACCIATA);
    gradinata(c,[-20,1,z*.90],[20,1,z*.90],[20,5.5,z*.99],[-20,5.5,z*.99]);
  }
  for(const x of [-30.93,30.93]) parete(c,x,-26,x,26,6.1,10.9,FACCIATA);
  c.dipinto(quad([-31,12.8,-27.7],[31,12.8,-27.7],[31,12.8,27.7],[-31,12.8,27.7]),SOFFITTO);
  for(let x=-28;x<=28;x+=7) {
    solido(c,x,12.45,0,.42,.55,55.4,0xdfd5bc);
    for(const z of [-13,-3,9]) solido(c,x+.25,12.1,z,.66,.12,3,0xf5edce);
  }
  piano(c,.34,-30,-24,-23,-10,0x48a7bb);
  torreTuffi(c,-26,-23,0xd4c19b);
  return 12.5;
}
function monumentale(c){
  pavimento(c,c.PX,c.PZ,[36,-37,32],'ceramica',0xd3c09d,2);
  // Campate lamellari scoperte in estate. I piedritti in legno si incurvano sulle spalle.
  const profilo=[[-24,.35],[-23.2,6],[-20,9.8],[-13,12.8],[0,14.4],[13,12.8],[20,9.8],[23.2,6],[24,.35]];
  for(let x=-27;x<=27;x+=9){
    for(let j=1;j<profilo.length;j++){
      const [za,ya]=profilo[j-1],[zb,yb]=profilo[j];
      trave(c,[x,ya,za],[x,yb,zb],.34,.52,LEGNO,'legno');
    }
  }
  for(const z of [-20,20]) solido(c,0,9.75,z,55,.15,.25,0x9c7959,'legno');
  // Club house del Fortino: corpo basso in muratura, aperture in sequenza.
  solido(c,0,3,-32,37,5.6,6,0xc0a37d);
  parete(c,-17,-28.94,17,-28.94,1.05,4.95,FACCIATA);
  solido(c,0,5.82,-32,38,.22,6.8,0x967351);
  sfondoPanoramico(c,-67,90,16);
  return 13;
}
function scandone(c){
  sala(c,36,32,14.4,0xb6b8b2);
  // La pianta ellittica è indipendente dai bordi rettangolari della vasca.
  const n=28;
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
    const punto=(ang,rx,rz,y)=>[Math.cos(ang)*rx,y,Math.sin(ang)*rz];
    const settore=[TRIBUNA[0]+(i%8)*250,TRIBUNA[1],250,TRIBUNA[3]];
    c.dipinto(quad(punto(a,26.3,25.0,1),punto(b,26.3,25.0,1),punto(b,33.8,30,7.8),punto(a,33.8,30,7.8)),settore);
  }
  for(const s of [-1,1]){
    parete(c,-35,s*31.92,35,s*31.92,8.1,12.0,VETRI);
    c.dipinto(quad([-36,12.4,s*32],[36,12.4,s*32],[36,16.3,0],[-36,16.3,0]),SOFFITTO);
  }
  for(let x=-32;x<=32;x+=8) for(const s of [-1,1]){
    trave(c,[x,12.2,32*s],[x,16.13,0],.26,.49,0xdddcd6);
    trave(c,[x,11.4,32*s],[x,15.1,0],.16,.19,0xa9aea9);
  }
  return 12;
}
function sciorba(c){
  pavimento(c,c.PX,c.PZ,[35,-35,31],'ceramica',0xd5d8ce,2);
  // Dall’alto si vede la copertura raccolta sulla tribuna lungo un lato della vasca.
  // Le travi scure attraversano i moduli e i lucernari fanno passare la luce diurna.
  for(let i=0;i<4;i++){
    const z=-28+i*5.0, y=12.4-i*.38;
    c.dipinto(quad([-29,y,z],[29,y,z],[29,y-.2,z+5.25],[-29,y-.2,z+5.25]),SOFFITTO);
    for(let x=-28;x<=28;x+=7) {
      trave(c,[x,y-.27,z],[x,y-.47,z+5.25],.21,.36,0x566976);
      if(x%14===0) solido(c,x+2,y-.34,z+2.6,.64,.12,3,0xe3e9e7);
    }
    for(const x of [-29,29]) parete(c,x,z,x,z+5.1,.5,y-.4,VETRI);
  }
  solido(c,0,8.35,-18,59,1.30,1.1,0x984854);
  for(let x=-28;x<=28;x+=7){
    solido(c,x,4.2,-26,.34,7.8,.34,0x79878a);
    solido(c,x,7.67,-17.73,1.68,.16,.54,0xffe6bd);
  }
  for(const x of [-29.4,29.4]) solido(c,x,.36,0,.24,.08,57,0x738a8e);
  sfondoPanoramico(c,-58,78,25);
  return 11;
}

function sfondoPanoramico(c,z,metà,altezza){
  parete(c,-metà,z,metà,z,-.6,altezza,SFONDO);
  // I risvolti mantengono lo sfondo anche guardando dalla porta, senza ripetere il punto caratteristico davanti.
  for(const x of [-metà,metà]) parete(c,x,z,x,32,-.6,altezza*.68,SFONDO);
}
function lastraMare(extra,xa,xb,za,zb,y){
  extra.push(parte(quad([xa,y,za],[xb,y,za],[xb,y,zb],[xa,y,zb]),TIPI_DINTORNI.mare,0x24779c));
}
function sella(c,extra){
  // L’acqua animata del campo e il mare esterno si incontrano alla stessa quota.
  const x=c.PX,z=c.PZ,R=205;
  for(const s of [-1,1]){
    lastraMare(extra,-R,R,s*z,s*R,-.035);
    lastraMare(extra,s*x,s*R,-z,z,-.035);
  }
  // Pontili tecnici per arbitro, panchine e gradinate temporanee. Le testate restano aperte al mare.
  for(const s of [-1,1]){
    solido(c,0,.09,s*(z+5.8),46,.41,11,0xac9575,'legno');
    solido(c,s*20,.10,0,6.3,.4,25.3,0xa48f70,'legno');
    for(let i=-16;i<=16;i+=4) solido(c,i,-.15,s*(z+11.1),2.7,.45,.7,0x3c5965);
  }
  // I galleggianti sostengono anche la fila posteriore della tribuna.
  solido(c,0,.04,-23.9,45.4,.65,4.5,0xa08c71,'legno');
  for(let i=-21;i<=21;i+=3.5) solido(c,i,-.14,-26,2.92,.68,.72,0x365466);
  for(const [x,z] of [[-24,-36],[30,-29]]) barca(c,x,z,1.30);
  parete(c,-89,-92,96,-92,-.55,35,SFONDO);
  return 0;
}
function suSiccu(c,extra){
  pavimento(c,c.PX,c.PZ,[33,-28,28],'pietra',0xd2c7af,2);
  // Banchina in muratura e acqua del porto a quota inferiore rispetto al bordo vasca.
  for(const z of [-28,28]) solido(c,0,-.55,z,66,1.7,.9,0xc2b59b);
  for(const x of [-33,33]) solido(c,x,-.55,0,.9,1.7,56,0xc2b59b);
  lastraMare(extra,-130,130,-140,140,-1.34);
  for(const x of [-34,-18,2,21,39]) barca(c,x,-36-Math.abs(x)*.37);
  // Nelle foto del club la vasca scoperta si chiude con una vetrata inclinata,
  // una torretta quadrata e un edificio basso sul lato con tende bianche a cuspide.
  solido(c,-29,2.45,-1,7.2,4.32,31.8,0xe2dfcc);
  parete(c,-25.34,-16,-25.34,14,.62,3.55,VETRI);
  c.dipinto(quad([-25.3,3.6,-17],[-25.3,3.6,15],[-27.1,5.48,15],[-27.1,5.48,-17]),VETRI);
  for(let z=-17;z<=15;z+=4) trave(c,[-25.24,3.56,z],[-27.1,5.54,z],.085,.10,0x829e9d);
  solido(c,-30,3.4,-20,4.5,6.35,4.7,0xdedbc8);
  trave(c,[-30,6.6,-20],[-30,10.6,-20],.08,.08,ACCIAIO);
  solido(c,2,2.3,-29.3,25,4.0,4.5,0xe9e2d0);
  for(const x of [-7,0,7]){
    const z=-25.9;
    for(const d of [-1,1]) for(const e of [-1,1]) solido(c,x+3.1*d,1.93,z+2*e,.10,3.25,.10,0xf2eee6);
    for(const d of [-1,1]){
      const a=[x-3.23,3.55,z+d*2.15], b=[x+3.23,3.55,z+d*2.15], cima=[x,5.28,z];
      pannello(c,a,b,cima,cima,0xf5edda);
      pannello(c,[x+d*3.23,3.55,z-2.15],[x+d*3.23,3.55,z+2.15],cima,cima,0xe6dfcb);
    }
  }
  sfondoPanoramico(c,-93,112,20);
  return 0;
}
function barca(c,x,z,quota=0){
  const lunghezza=6.5+rumore(Math.floor(x+60))*3, y=-1.05+quota;
  for(const s of [-1,1])
    pannello(c,[x-1.6,y+.37,z+s*.85],[x+lunghezza*.40,y+.37,z+s*.83],[x+lunghezza*.72,y+.71,z],[x-1.74,y+.66,z+s*1.1],0xe9e9df);
  solido(c,x+.7,y+.43,z,4,.34,1.85,0xf3efe4);
  trave(c,[x+.65,y+.53,z],[x+.65,y+lunghezza*1.14,z],.12,.11,ACCIAIO);
  trave(c,[x-1.5,y+.5,z],[x+.65,y+lunghezza*1.14-.3,z],.045,.045,0x718189);
}

export const COSTRUISCI_PISCINA=Object.freeze({
  'foro-italico':foro, 'stadio-roma':stadioRoma, bianchi, monumentale, scandone, sciorba, sella, 'su-siccu':suSiccu,
});

function tracciato(x,punti,colore,chiuso=true,spessore=1){
  x.beginPath(); x.moveTo(...punti[0]);
  for(const punto of punti.slice(1)) x.lineTo(...punto);
  if(chiuso){x.closePath(); x.fillStyle=colore; x.fill();}
  else{x.strokeStyle=colore; x.lineWidth=spessore; x.stroke();}
}
// Fascia figurata originale: atleti, tuffi e onde nei toni dell’intonaco, dell’ocra e del verderame.
function fregio(x){
  const [rx,ry,w,h]=FACCIATA;
  x.fillStyle='#cec8b6'; x.fillRect(rx,ry,w,h);
  x.save(); x.translate(rx,ry); x.lineCap='round'; x.lineJoin='round';
  for(let i=0;i<20;i++){
    const a=48+i*102, b=58+(i%3)*16, rot=[-.5,.24,1.02,-.26][i%4];
    x.save(); x.translate(a,b); x.rotate(rot);
    const colore=['#a96c47','#518986','#b58656','#758885'][i%4];
    x.fillStyle=colore; x.beginPath(); x.ellipse(-4,-13,7.4,9,-.15,0,Math.PI*2); x.fill();
    tracciato(x,[[-9,0],[4,-1],[9,9],[5,30],[-5,36],[-11,15]],colore);
    tracciato(x,[[-6,4],[-20,12-i%3*13],[-33,-7-i%3*12]],colore,false,6.8);
    tracciato(x,[[3,3],[20,-10+i%4*4],[28,-27+i%4*8]],colore,false,7);
    tracciato(x,[[-5,31],[-17,52],[-30+i%3*16,70]],colore,false,9);
    tracciato(x,[[3,29],[17,45],[25,62-i%4*6]],colore,false,8); x.restore();
  }
  for(let j=0;j<3;j++){
    x.beginPath();
    for(let i=0;i<=w;i+=5){const y=165+j*9+5*Math.sin(i/23+j); if(i===0)x.moveTo(i,y);else x.lineTo(i,y);}
    x.strokeStyle=j%2?'#778e84':'#a48464';x.lineWidth=2;x.stroke();
  }
  // Tessere in controluce, senza campionare fotografie del mosaico.
  x.strokeStyle='rgba(245,231,201,.28)';x.lineWidth=1; x.beginPath();
  for(let i=0;i<w;i+=6){x.moveTo(i,0);x.lineTo(i,h);}
  for(let i=0;i<h;i+=6){x.moveTo(0,i);x.lineTo(w,i);}x.stroke(); x.restore();
}
function oblo(x){
  const [rx,ry,w,h]=FACCIATA;
  x.fillStyle='#d9c99f'; x.fillRect(rx,ry,w,h);
  for(let i=0;i<13;i++){
    const a=rx+w*(i+.5)/13,b=ry+h*.52,r=h*.25;
    x.fillStyle='#9d927d'; x.beginPath();x.arc(a,b,r+5,0,2*Math.PI);x.fill();
    const g=x.createLinearGradient(a-r,b-r,a+r,b+r);g.addColorStop(0,'#e4f2eb');g.addColorStop(.65,'#abd4da');g.addColorStop(1,'#73aab9');
    x.fillStyle=g;x.beginPath();x.arc(a,b,r,0,2*Math.PI);x.fill();
    x.fillStyle='#ece6d0'; x.fillRect(a-2,b-r,4,r*2);x.fillRect(a-r,b-2,r*2,4);
  }
  x.fillStyle='#ada181';x.fillRect(rx,ry+h-12,w,6);
}
function alberi(x,profilo,pini){
  for(let i=0;i<112;i++){
    const a=i/111*2048, y=profilo(a)+3, altezza=(pini?19:8)+rumore(i*31+12)*(pini?22:14);
    x.fillStyle='#7d7963';x.fillRect(a-1.6,y-altezza,3.2,altezza+10);
    x.fillStyle=['#506d5c','#607d66','#698069','#768b72'][i%4];
    x.beginPath();x.ellipse(a,y-altezza,altezza*(pini?.60:.41),altezza*(pini?.22:.43),0,0,Math.PI*2);x.fill();
  }
}
function paesaggio(x,id){
  const [rx,ry,w,h]=SFONDO;
  x.save(); x.beginPath();x.rect(rx,ry,w,h);x.clip();x.translate(rx,ry);
  if(id==='sella'){
    // Il punto di vista dal mare separa il torrione calcareo, la sella e la
    // sommità tabulare. La vegetazione copre le pendici meno ripide.
    const costa=[[0,253],[180,242],[280,222],[430,203],[540,166],[660,129],[790,113],[905,92],[930,47],
      [956,37],[969,42],[976,61],[983,88],[1012,103],[1093,116],[1140,108],[1210,75],[1275,62],[1350,61],
      [1410,53],[1448,65],[1476,97],[1520,118],[1534,157],[1584,167],[1616,202],[1704,215],[1800,247],[2048,253]];
    const cresta=[];
    for(let i=1;i<costa.length;i++){
      const [x0,y0]=costa[i-1],[x1,y1]=costa[i], n=Math.max(2,Math.ceil(Math.abs(x1-x0)/5));
      for(let j=0;j<n;j++){const t=j/n;cresta.push([x0+t*(x1-x0),y0+t*(y1-y0)+2.5*rumore(i*971+j)]);}
    }
    cresta.push(costa[costa.length-1]);
    tracciato(x,[...cresta,[w,h],[0,h]],'#adb1a0');
    // La roccia esposta è più chiara vicino agli strapiombi, poi passa alla macchia.
    const foto=x.createImageData(w,h);
    let indice=0;
    for(let u=0;u<w;u++){
      while(indice<cresta.length-2&&cresta[indice+1][0]<u) indice++;
      const [xa,ya]=cresta[indice],[xb,yb]=cresta[indice+1];
      const y0=ya+(yb-ya)*(u-xa)/(xb-xa||1);
      const parete=Math.max(0,1-Math.abs(u-954)/72,1-Math.abs(u-1398)/160);
      for(let v=Math.ceil(y0);v<h;v++){
        const profondita=(v-y0)/(h-y0), ghiaia=rumore(u*809+v);
        const bosco=Math.sin(u*.030+v*.083)*.14+Math.cos(u*.081-v*.097)*.09+Math.sin(u*.014-v*.14)*.09;
        const macchia=Math.max(0,Math.min(1,(profondita+bosco+ghiaia*.18-(.21+parete*.60))/.23));
        const piega=Math.sin(u*.041+v*.019)*.4+Math.cos(u*.087+v*.031)*.2+Math.sin(u*.011-v*.059)*.2+ghiaia*.22;
        const j=(v*w+u)*4;
        const roccia=17*piega+(parete-.3)*15;
        foto.data[j]=(180+roccia)*(1-macchia)+(101+18*piega)*macchia;
        foto.data[j+1]=(178+roccia)*(1-macchia)+(118+18*piega)*macchia;
        foto.data[j+2]=(158+roccia)*(1-macchia)+(94+16*piega)*macchia;
        foto.data[j+3]=255;
      }
    }
    // putImageData ignora le trasformazioni correnti del canvas.
    x.putImageData(foto,rx,ry);
  }else{
    const citta=id==='su-siccu', liguria=id==='sciorba';
    const profilo=a=>citta?147-40*Math.cos((a-430)/380)-22*Math.sin(a/217):
      liguria?113+28*Math.sin(a/183)+44*Math.sin(a/319)-12*Math.cos(a/73):179-25*Math.sin(a/372)+12*Math.cos(a/211);
    const bordo=Array.from({length:113},(_,i)=>{const a=i*w/112;return [a,profilo(a)+rumore(i+53)*6];});
    tracciato(x,[...bordo,[w,h],[0,h]],citta?'#aba696':liguria?'#81998e':'#8f9e89');
    if(citta||liguria){
      for(let i=0;i<(citta?365:140);i++){
        const a=rumore(i*13+2)*w, b=profilo(a)+8+rumore(i*71+1)*(h-profilo(a)-15);
        const dw=6+rumore(i*18+1)*16,dh=6+rumore(i*16+1)*18;
        x.fillStyle=['#d8c8af','#c8ae91','#c7b9aa','#decdb2','#cab8a3'][i%5];
        x.fillRect(a,b-dh,dw,dh);x.fillStyle='#a18a77';x.fillRect(a-1,b-dh-2,dw+2,3);
        x.fillStyle='#7e817b'; for(let u=3;u<dw-2;u+=5)x.fillRect(a+u,b-dh+3,2,4);
      }
    }else alberi(x,profilo,id==='stadio-roma');
    if(citta){x.fillStyle='#aaaca3';x.fillRect(0,h-8,w,8);}
  }
  x.restore();
}
function dipingiAtlante(id){
  const c=tela(2048,1024), x=pennello(c);
  dipingiCielo(x);
  if(['foro-italico','bianchi','sciorba','scandone'].includes(id)){
    const [rx,ry,w,h]=SOFFITTO;
    x.fillStyle=id==='foro-italico'?'#d8d1c5':'#c4cdca'; x.fillRect(rx,ry,w,h);
    for(let i=0;i<w;i+=id==='foro-italico'?253:65){
      x.fillStyle='rgba(77,81,75,.22)'; x.fillRect(rx+i,ry,2,h);
    }
  }
  finestre(x,VETRI,16,{telaio:id==='foro-italico'?'#d8cfb9':'#a5b1ad',vetro:'#92bbc2',cielo:'#e1eded',montanti:2});
  const sedile=id==='bianchi'?'#b15549':id==='scandone'?'#538cac':'#7998ac';
  folla(x,TRIBUNA,{righe:10,sedile,seme:17,densita:.64,maglie:['#31526d','#c3c6b8','#a78872','#adb6a6','#9a7660']});
  if(id==='foro-italico') fregio(x);
  if(id==='bianchi') oblo(x);
  if(id==='monumentale') finestre(x,FACCIATA,11,{telaio:'#c9ae85',vetro:'#698785',cielo:'#b7c8ba',arco:true,montanti:1});
  if(['stadio-roma','monumentale','sciorba','sella','su-siccu'].includes(id)) paesaggio(x,id);
  return c;
}
export function creaPiscinaItaliana(scene,id,PX,PZ,tempo){
  const c={...costruttore(CELLE),PX,PZ}, extra=[];
  const tetto=COSTRUISCI_PISCINA[id](c,extra);
  c.cielo();
  return creaDintorniDa(scene,PX,PZ,tempo,{
    parti:[...c.parti(),...extra],lontano:dipingiAtlante(id),tetto,
    vicino:atlanteVicino(CELLE,{
      pietra:intonaco('#edebe6',13),ceramica:piastrelle('#efece4','#c0bbb2',32,25),
      metallo:lamiera('#eff0ee','#d7ddda'),legno:lamiera('#efe4cf','#d5c6ac'),
    }),nome:'Impianto — '+nomeImpianto(id),
  });
}
