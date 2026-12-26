// Sagome, coperture e materiali degli impianti. Le quote sono in metri di scena.
// Le fonti e le parti interpretate sono in docs/verifiche/piscine-italiane.md.
import * as THREE from 'three';
import { creaDintorniDa, dipingiCielo, hashDintorni as rumore, parte, pennello, tela, TIPI_DINTORNI } from './dintorni.js';
import { atlanteVicino, costruttore, finestre, folla, intonaco, lamiera, pavimento, piastrelle, quad, scatola } from './impianti-sale.js';
// Promontorio: «Sella del Diavolo.jpg» di Redef87, Wikimedia Commons, CC BY-SA 4.0.
// Ritaglio, scontorno e colori adattati con la stessa licenza. Vedi public/licenze/poetto.txt.
import fotoPoetto from './paesaggi/poetto.webp?inline';
import foroFregio from './paesaggi/foro-italico-fregio.webp?inline';
import { caricatoreImmagineAtlante } from './immagine-atlante.js';
import { dipingiPavimentoForo, pavimentoForo } from './foro-pavimento.js';
import { monumentale as salaMonumentale, dipingiMonumentale } from './monumentale.js';
import { bianchi, dipingiBianchi } from './bianchi.js';
import { architetturaScandone, dipingiScandone } from './scandone.js';
import { gradinateCoperte, dipingiGradinateCoperte } from './gradinate-coperte.js';
import { nomeImpianto } from '../dati/impianti.js';

const CELLE={ pietra:[0,0], ceramica:[1,0], metallo:[2,0], legno:[3,0] };
const VETRI=[2,2,2044,188], TRIBUNA=[2,200,2044,144], FACCIATA=[2,354,2044,216], SFONDO=[2,582,2044,258];
const SOFFITTO=[2,843,2044,16];
const PIETRA=0xe0dace, ACCIAIO=0x9caab0;
const distanza=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

function pannello(c,a,b,d,e,colore,cella='pietra'){
  return c.muro(quad(a,b,d,e),cella,colore,2,2,distanza(a,b),distanza(b,d));
}
// Il piano è campionato in metri lungo e attraverso le tavole. Lo stesso rettangolo
// dell’atlante serve anche alla fascia verticale, senza stirarla su tutta la banchina.
function pontile(c,x,z,w,d){
  const g=new THREE.BoxGeometry(w,.44,d), pos=g.attributes.position, norm=g.attributes.normal, uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const px=pos.getX(i), pz=pos.getZ(i);
    const sx=w>d?px:pz, di=w>d?pz:px;
    const u=Math.abs(norm.getY(i))>.5?sx:Math.abs(norm.getX(i))>.5?pz:px;
    const v=Math.abs(norm.getY(i))>.5?di:pos.getY(i);
    uv.setXY(i,u/3.2,v/1.6);
  }
  // Il legno posa sul calpestio a .30 m. Risolve la coincidenza fra le due facce.
  g.translate(x,.093,z);c.muro(g,'legno',0xcabb9d,1,1);
}
function tavolePontile(x,w){
  const assi=['#bba786','#c7b397','#b5a58b','#c4b8a0','#b6a48a','#c8b79c','#bdac90','#c0b49f'];
  x.fillStyle='#756f62';x.fillRect(0,0,w,w);
  const h=w/assi.length;
  for(let i=0;i<assi.length;i++){
    const sy=i*h, testa=w*rumore(i+4);
    x.fillStyle=assi[i];x.fillRect(0,sy+1,w,h-1);
    x.fillStyle='rgba(248,233,200,.55)';x.fillRect(0,sy+1,w,1);
    for(let n=0;n<6;n++){
      const u=w*rumore(i*11+n+19),v=sy+3+rumore(i*17+n+33)*(h-6);
      x.strokeStyle=n%2?'rgba(105,88,68,.24)':'rgba(248,232,206,.4)';
      x.lineWidth=.85;x.beginPath();x.moveTo(u-20,v);x.quadraticCurveTo(u,v-1.6,u+24,v);x.stroke();
    }
    x.fillStyle='rgba(80,77,65,.58)';x.fillRect(testa,sy+1,1,h-1);
    for(const dy of [4,h-3])x.fillRect(testa+3,sy+dy,1.3,1.3);
  }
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

// Le due lunghe vetrate hanno telai continui. Le zone sono riservate a questa
// sala: il pavimento usa VETRI, il mosaico della testata FACCIATA.
const FINESTRA_FORO=[3,201,1018,142], PORTA_FORO=[1028,201,255,142];
const VETRI_TESTATA_FORO=[1770,204,266,135];
const LUCE_FORO=[3,584,991,254], INTONACO_FORO=[1308,209,196,123], TRAVERTINO_FORO=[1544,209,196,123];
const BASE_FREGIO='#c8c0b2';
// Sagome intere tratte dall'unico fregio originale (coordinate sul bozzetto
// 768×119). Le maschere seguono i vuoti fra arti, code e figure adiacenti.
const FIGURE_FORO={
  cavallo:{zona:[1004,586,201,245],da:51,a:160,maschera:[[52,0],[160,0],[160,65],[132,85],[129,117],[51,117],[54,67],[56,47]]},
  atleta:{zona:[1216,586,95,245],da:333,a:384,maschera:[[338,0],[384,0],[384,119],[331,119],[337,56]]},
  tuffatore:{zona:[1321,586,231,245],da:562,a:688,maschera:[[562,0],[686,0],[686,89],[684,116],[641,116],[607,75],[580,46]]},
  coppia:{zona:[1562,586,158,245],da:682,a:768,maschera:[[685,0],[768,0],[768,119],[680,119],[686,98]]},
  ippocampo:{zona:[1731,586,311,245],da:419,a:610,maschera:[[419,0],[561,0],[580,43],[609,72],[610,119],[419,119]]},
};
// I 3 px interni e le guardie esterne proteggono la pietra nelle mipmap.
const FREGIO_MURO=[FACCIATA[0]+3,FACCIATA[1]+3,FACCIATA[2]-6,FACCIATA[3]-6];
function estraiFigureForo(mappa){
  const tela=mappa.image, x=pennello(tela);
  for(const {zona:[sx,sy,sw,sh],da,a,maschera} of Object.values(FIGURE_FORO)){
    x.save();x.translate(sx,sy);x.scale(sw/(a-da),sh/119);x.translate(-da,0);
    x.beginPath();x.moveTo(...maschera[0]);
    for(const punto of maschera.slice(1)) x.lineTo(...punto);
    x.closePath();x.clip();x.drawImage(tela,...FACCIATA,0,0,768,119);x.restore();
  }
  mappa.needsUpdate=true;
}
function gruppiForo(c,X,ZN){
  function gruppo(asse,fisso,centro,base,alto,id){
    const motivo=FIGURE_FORO[id];
    const semilarghezza=(alto-base)*6.45*(motivo.a-motivo.da)/1536;
    const da=centro-semilarghezza,a=centro+semilarghezza;
    if(asse==='x') parete(c,da,fisso,a,fisso,base,alto,motivo.zona);
    else parete(c,fisso,da,fisso,a,base,alto,motivo.zona);
  }
  // Il secondo fregio occupa la parte ALTA della testata opposta ai tuffi.
  // Le figure seguono un'unica linea di terra, col nuotatore che si slancia
  // verso l'ippocampo. Nessun dipinto sui davanzali o sui parapetti.
  const testata=X-.061, base=6.14, alto=12.08;
  gruppo('z',testata,-20.3,base,alto,'atleta');
  gruppo('z',testata,-15.52,base,alto,'cavallo');
  gruppo('z',testata,-8.25,base,alto,'tuffatore');
  gruppo('z',testata,1.18,base,alto,'ippocampo');
  gruppo('z',testata,11.5,base,alto,'coppia');
  // Un solo richiamo piccolo, in alto sulla parete finestrata di sinistra
  // guardando dalla pedana, tra l'angolo della sala e il primo telaio.
  gruppo('x',ZN+.08,-23.6,9.54,10.90,'coppia');
}
function dipingiVetriForo(x){
  // L'intonaco e il fregio usano lo stesso ramo di illuminazione, così il
  // bordo della pittura si perde nella parete senza diventare una targa.
  x.fillStyle=BASE_FREGIO; x.fillRect(1300,201,216,140);
  x.fillStyle='#e6dfcf'; x.fillRect(1535,201,220,140);
  // Travertino della torre e degli spalti. Vene sottili sulla medesima pietra dei
  // frontalini, con pori allungati visibili solo quando la camera si avvicina.
  const [sx,sy,sw,sh]=TRAVERTINO_FORO;
  for(let i=0;i<175;i++){
    const u=sx+sw*rumore(i+15),v=sy+sh*rumore(i+19);
    x.fillStyle=i%3?'rgba(142,126,107,.21)':'rgba(255,249,225,.75)';
    x.fillRect(u,v,1+rumore(i+44)*6,1);
  }
  for(const {zona:[a,b,w,h]} of Object.values(FIGURE_FORO)){
    x.fillStyle=BASE_FREGIO;x.fillRect(a-3,b-3,w+6,h+6);
  }
  const [a,b,w,h]=FINESTRA_FORO, vetro=x.createLinearGradient(0,b,0,b+h);
  vetro.addColorStop(0,'#e1e9e9'); vetro.addColorStop(.38,'#d7e6ea');
  vetro.addColorStop(.7,'#c7dce0'); vetro.addColorStop(1,'#b4caca');
  x.fillStyle=vetro; x.fillRect(a,b,w,h);
  // Riflessi all’esterno in basso, la luce del cielo nelle lastre alte.
  x.save();x.beginPath();x.rect(a,b,w,h);x.clip();
  for(let i=0;i<42;i++){
    const u=a+i*w/40, v=b+h*(.81+.08*Math.sin(i*.72));
    x.fillStyle='rgba(103,125,109,.21)';x.beginPath();x.ellipse(u,v,17+11*rumore(i),8+rumore(i+2)*8,0,0,2*Math.PI);x.fill();
  }
  for(let i=0;i<8;i++){
    x.fillStyle='rgba(255,255,255,.15)';
    x.beginPath();x.moveTo(a+i*134,b);x.lineTo(a+i*134+36,b);x.lineTo(a+i*134-50,b+h);x.lineTo(a+i*134-70,b+h);x.fill();
  }
  // Spallette in ombra e luce radente del traverso. Sono dentro il vano già mappato.
  const sguincio=x.createLinearGradient(0,b,0,b+h*.23);
  sguincio.addColorStop(0,'rgba(49,56,59,.53)');sguincio.addColorStop(1,'rgba(62,74,79,0)');
  x.fillStyle=sguincio;x.fillRect(a,b,w,h*.23);
  for(let i=0;i<=7;i++){
    const xf=a+i*w/7;
    x.fillStyle='rgba(59,73,78,.17)';x.fillRect(xf+2,b,7,h);
    x.fillStyle='#d2d3bf';x.fillRect(xf-4,b,2,h);
    x.fillStyle='#586866';x.fillRect(xf-2,b,5,h);
  }
  for(let i=0;i<=4;i++){x.fillStyle='#708484';x.fillRect(a,b+i*h/4-1.6,w,3.2);}
  x.restore();
  // La finestratura raccolta sotto il fregio di fronte ai tuffi ha tre
  // telai scuri; il traverso centrale corre per tutta la loro larghezza.
  const [tx,ty,tw,th]=VETRI_TESTATA_FORO, cristallo=x.createLinearGradient(0,ty,0,ty+th);
  cristallo.addColorStop(0,'#c7d4d6');cristallo.addColorStop(1,'#9bafb1');
  x.fillStyle='#565e5e';x.fillRect(tx-2,ty-2,tw+4,th+4);
  x.fillStyle=cristallo;x.fillRect(tx+2,ty+4,tw-4,th-8);
  x.fillStyle='#586363';
  for(let i=1;i<12;i++){
    const spessore=i%4===0?2.8:1.4;
    x.fillRect(tx+i*tw/12-spessore*.5,ty,spessore,th);
  }
  x.fillRect(tx,ty+th*.52,tw,2.4);
  const [da,db,dw,dh]=PORTA_FORO;
  x.fillStyle='#625f59';x.fillRect(da,db,dw,dh);
  const riflesso=x.createLinearGradient(0,db,0,db+dh);
  riflesso.addColorStop(0,'#c5dae0');riflesso.addColorStop(.5,'#8eacae');riflesso.addColorStop(1,'#77908c');
  for(let i=0;i<2;i++){
    x.fillStyle=riflesso;x.fillRect(da+7+i*dw/2,db+6,dw/2-13,dh-13);
    x.fillStyle='#546866';x.fillRect(da+7+i*dw/2,db+dh*.42,dw/2-13,3);
    x.fillRect(da+7+i*dw/2,db+dh*.67,dw/2-13,3);
  }
  const [lx,ly,lw,lh]=LUCE_FORO;
  x.fillStyle='#d5d4cb';x.fillRect(lx,ly,lw,lh);
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const v=224+Math.floor(rumore(i+j*8+32)*9);
    x.fillStyle='rgb('+v+','+(v+1)+','+(v-4)+')';
    x.fillRect(lx+i*lw/8+3,ly+j*lh/4+1,lw/8-5,lh/4-2);
  }
}
function soffittoForo(c){
  // Il soffitto arretra fisicamente verso i pannelli luminosi dentro ogni
  // cassetta. Dal bordo vasca se ne legge anche lo spessore.
  const estremiX=[-25,-13,-1,11,25], estremiZ=[-25.3,-12.5,2.4,17.5];
  const base=12.9, volta=13.45;
  // Alcune facce inclinate appaiono dal retro in una ripresa molto radente:
  // dietro ai cassettoni c'è il solaio continuo, appena sopra la sorgente di luce.
  c.dipinto(quad([-25.2,13.50,-25.5],[25.2,13.50,-25.5],[25.2,13.50,17.7],[-25.2,13.50,17.7]),INTONACO_FORO);
  for(let i=0;i<estremiX.length-1;i++)for(let j=0;j<estremiZ.length-1;j++){
    const x0=estremiX[i],x1=estremiX[i+1],z0=estremiZ[j],z1=estremiZ[j+1];
    const esterno=[[x0,base,z0],[x1,base,z0],[x1,base,z1],[x0,base,z1]];
    const interno=[[x0+.64,volta,z0+.63],[x1-.64,volta,z0+.63],[x1-.64,volta,z1-.63],[x0+.64,volta,z1-.63]];
    for(let k=0;k<4;k++){
      const n=(k+1)%4;
      c.dipinto(quad(esterno[k],esterno[n],interno[n],interno[k]),SOFFITTO,k%2?0xd4d3ca:0xe9e5d8);
    }
    c.dipinto(quad(...interno),LUCE_FORO);
  }
}
function torreForo(c){
  const centrale=-18.25, base=.315, altezza=10.4, pietra=0xfff9ed;
  for(const z of [-1.57,1.57]){
    // Montanti a sezione piena: il basamento si allarga verso il bordo e
    // il pannello posteriore resta aperto, come nella foto frontale della torre.
    trave(c,[centrale+.05,base,z*1.22],[centrale,altezza,z],.57,.51,pietra,'pietra');
    trave(c,[centrale-1.68,base,z*1.10],[centrale-1.22,altezza,z],.40,.43,pietra,'pietra');
    // La costa di marmo guarda il campo e rimane chiara davanti al fregio.
    c.dipinto(quad([centrale+.34,base,z*1.22-.24],[centrale+.34,base,z*1.22+.24],
      [centrale+.29,altezza,z+.24],[centrale+.29,altezza,z-.24]),TRAVERTINO_FORO);
  }
  for(const [quota,lunghezza] of [[4.85,3.86],[9.83,4.52]]){
    const dietro=centrale-1.45, punta=dietro+lunghezza;
    solido(c,(dietro+punta)/2,quota,0,lunghezza,.42,3.54,pietra);
    c.dipinto(quad([punta+.01,quota-.19,1.77],[punta+.01,quota-.19,-1.77],
      [punta+.01,quota+.12,-1.77],[punta+.01,quota+.12,1.77]),TRAVERTINO_FORO);
    c.dipinto(quad([dietro,quota-.215,1.77],[punta,quota-.215,1.77],
      [punta,quota-.215,-1.77],[dietro,quota-.215,-1.77]),TRAVERTINO_FORO,0x9a9080,new THREE.Vector3(0,100,0));
    // Il rivestimento antiscivolo prosegue come un labbro sul fronte.
    solido(c,(dietro+punta)/2,quota+.23,0,lunghezza+.03,.17,3.55,0xad6b4c);
    for(const z of [-1.67,1.67]){
      trave(c,[dietro,quota+.93,z],[punta-.38,quota+.93,z],.08,.08,0x515d5b);
      for(const x of [dietro,punta-.42]) trave(c,[x,quota+.1,z],[x,quota+.95,z],.08,.08,0x515d5b);
    }
  }
  // La scala si legge sul vuoto centrale anche dalla porta opposta.
  const scala=centrale-1.18;
  for(const z of [-.38,.38]) solido(c,scala,5.24,z,.095,9.78,.09,0x626966);
  for(let y=.74;y<9.78;y+=.34){
    c.dipinto(quad([scala+.05,y,-.4],[scala+.05,y,.4],[scala+.05,y+.065,.4],[scala+.05,y+.065,-.4]),SOFFITTO,0x646a67);
  }
  // Trampolini verdi ai lati della torre: mensola, traliccio a V e pedana
  // sporgente sull’acqua. Il centro della porta resta completamente libero.
  for(const z of [-5.4,5.4]){
    const x=-17.1;
    solido(c,x,1.52,z,3.65,.17,.56,0x5ca88f);
    for(const dz of [-.46,.46]){
      trave(c,[x-1.02,base,z+dz],[x-.2,1.4,z+dz],.09,.09,pietra);
      trave(c,[x+.65,base,z+dz],[x-.2,1.4,z+dz],.09,.09,pietra);
    }
  }
}
const SALA_FORO={X:25,ZN:-25.3,ZS:17.5,H:12.92};
function ombreForo(materiale){
  const configuraDintorni=materiale.onBeforeCompile;
  const chiaveDintorni=materiale.customProgramCacheKey();
  materiale.customProgramCacheKey=()=>chiaveDintorni+'-luce-architettonica';
  const {X,ZN,ZS,H}=SALA_FORO;
  materiale.onBeforeCompile=shader=>{
    configuraDintorni(shader);
    // Le parti dipinte sono senza luci dinamiche. Usiamo le stesse coordinate
    // sul fregio e sul suo muro: la luce del vano attraversa il disegno senza stacchi.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(vTipo == 0 || vTipo == 1){
        vec2 pareti = vec2(${X.toFixed(2)} - abs(vDintorni.x),
          min(vDintorni.z - (${ZN}), ${ZS} - vDintorni.z));
        float muro = 1.0 - smoothstep(0.35, 2.8, min(pareti.x, pareti.y));
        float angolo = 1.0 - smoothstep(0.0, 4.2, max(pareti.x, pareti.y));
        float sottoCornice = smoothstep(${H}-2.6, ${H}-0.06, vDintorni.y);
        float piede = 1.0 - smoothstep(0.30, 2.2, vDintorni.y);
        float ombra = muro * (0.25*sottoCornice + 0.19*piede) + 0.20*angolo;
        if(vDintorni.y < 0.36){
          // I montanti della torre e quelli delle grandi finestre si appoggiano
          // al pavimento. La penombra si dissolve entro il primo metro e mezzo.
          vec2 torre = abs(vec2(vDintorni.x+19.0, abs(vDintorni.z)-1.78)) - vec2(.93,.26);
          ombra += 0.46*(1.0-smoothstep(0.0,1.35,length(max(torre,0.0))));
          float pilastro = abs(mod(vDintorni.x+4.11,8.22)-4.11);
          ombra += 0.18*(1.0-smoothstep(0.0,1.5,pilastro))*(1.0-smoothstep(.35,2.4,pareti.y));
        }
        outgoingLight *= vec3(1.0) - clamp(ombra,0.0,0.58)*vec3(1.0,.95,.83);
      }
      #include <opaque_fragment>`);
  };
}
function foro(c){
  const {X,ZN,ZS,H}=SALA_FORO;
  // Il bordo dell’arena copre già la fascia sud; i tratti aggiuntivi di
  // pavimento servono alle spalle delle gradinate e dietro la testata.
  pavimento(c,c.PX,c.PZ,[X,ZN,c.PZ+7.3],'pietra',0xd1cdc3,3);
  for(const z of [ZN,ZS]) parete(c,-X,z,X,z,0,H,INTONACO_FORO);
  parete(c,-X,ZS,-X,ZN,0,H,INTONACO_FORO);
  parete(c,X,ZN,X,ZS,0,H,INTONACO_FORO);
  // Il fregio occupa la testata intera sopra le due porte del Palazzo delle Terme.
  parete(c,-X+.045,ZS-.2,-X+.045,ZN+.2,6.17,12.25,FREGIO_MURO);
  for(const z of [-7.1,7.1]) parete(c,-X+.064,z+1.01,-X+.064,z-1.01,.36,3.48,PORTA_FORO);
  const campate=[-24.65,-16.43,-8.22,0,8.22,16.43,24.65];
  for(let i=0;i<campate.length-1;i++){
    const a=campate[i]+.40,b=campate[i+1]-.40;
    const inizioNord=i===0?a+2.4:a;
    for(const [basso,alto] of [[4.95,8.12],[8.65,11.98]]) parete(c,inizioNord,ZN+.08,b,ZN+.08,basso,alto,FINESTRA_FORO);
    // Filari sovrapposti anche nella grande parete vetrata, a tutta altezza.
    for(const [basso,alto] of [[1.13,4.65],[4.75,8.24],[8.34,11.98]]) parete(c,b,ZS-.08,a,ZS-.08,basso,alto,FINESTRA_FORO);
  }
  for(const z of [ZN,ZS]) for(const x of campate.slice(1,-1)){
    const colonna=new THREE.CylinderGeometry(.41,.46,12.18,7,1,true,z===ZN?-Math.PI/2:Math.PI/2,Math.PI);
    colonna.translate(x,6.48,z+(z===ZN?.20:-.20));c.muro(colonna,'pietra',0xe8e5d6);
  }
  gruppiForo(c,X,ZN);
  parete(c,X-.056,-6.3,X-.056,5.3,3.55,5.74,VETRI_TESTATA_FORO);
  // Anche la testata opposta mantiene i varchi bassi liberi sotto il fregio.
  for(const z of [-8.7,7.7]) parete(c,X-.045,z-1,X-.045,z+1,.38,3.5,PORTA_FORO);
  // Le file della tribuna storica sono gradoni continui. La seduta segue
  // l'altezza del bacino dei tifosi nelle tre file occupate del modello.
  for(const r of [0,1,3,4,6,7]){
    const y=.3+(r+1)*.52, z=-c.PZ-5.4-r*.82;
    for(const [a,b] of [[-22,-8.2],[-6.6,6.6],[8.2,22]]){
      const davanti=z-.15, dietro=z-.74, h=y+.37;
      c.dipinto(quad([a,h,davanti],[b,h,davanti],[b,h,dietro],[a,h,dietro]),TRAVERTINO_FORO,0xd3cfc6);
      c.dipinto(quad([a,y,davanti],[b,y,davanti],[b,h,davanti],[a,h,davanti]),INTONACO_FORO,0xd0cdc6);
    }
  }
  soffittoForo(c);c.torreInTestata(torreForo);pavimentoForo(c,VETRI);
  return 12.9;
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
function monumentale(c){
  gradinateCoperte(c,'monumentale');
  return salaMonumentale(c);
}
function scandone(c){
  gradinateCoperte(c,'scandone');return architetturaScandone(c);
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
  // Un pontile sottile per arbitro e tavolo. I piccoli spalti laterali poggiano sui cassoni.
  pontile(c,0,-z-2.0,45,3.8);
  pontile(c,0,z+2,45,3.8);
  for(const s of [-1,1]){
    pontile(c,s*19.4,0,6.8,26.8);
    for(let i=-16;i<=16;i+=4) solido(c,i,-.15,s*(z+3.83),2.75,.46,.74,0x3c5965);
  }
  for(const [x,z] of [[-32,-37],[39,-27]]) barca(c,x,z,1.30);
  rivaPoetto(c,extra);
  // Un unico nastro curvo con UV continui. La costa digrada al mare su
  // entrambe le estremità, anche inquadrando la baia da dietro la porta.
  const settori=20;
  for(let i=0;i<settori;i++){
    const a=(-52+i*172/settori)*Math.PI/180, b=(-52+(i+1)*172/settori)*Math.PI/180;
    parete(c,120*Math.sin(a),-120*Math.cos(a),120*Math.sin(b),-120*Math.cos(b),-.36,44,
      [SFONDO[0]+SFONDO[2]*i/settori,SFONDO[1],SFONDO[2]/settori,SFONDO[3]]);
  }
  return 0;
}
function rivaPoetto(c,extra){
  // La battigia curva verso il primo piano sulla destra. Ovest resta acqua fino all’orizzonte.
  const riva=[[-25,-114],[-12,-110],[2,-107],[16,-104],[32,-98],[46,-90],
    [60,-79],[68,-66],[75,-51],[81,-35],[91,-16],[104,7],[119,25]];
  const chiaro=new THREE.Color(0x56c2bb), profondo=new THREE.Color(0x24779c);
  const sabbiaBagnata=new THREE.Color(0xac9474), sabbiaUmida=new THREE.Color(0xd0bda0), sabbiaAsciutta=new THREE.Color(0xe9dcc4);
  function arenile(a,b,d,e,riva,margine){
    const faccia=pannello(c,a,b,d,e,0xffffff), pos=faccia.attributes.position, colori=faccia.attributes.color;
    for(let i=0;i<pos.count;i++){
      const tinta=pos.getY(i)<(a[1]+d[1])/2?riva:margine;
      colori.setXYZ(i,tinta.r,tinta.g,tinta.b);
    }
  }
  for(let i=1;i<riva.length;i++){
    const [xa,za]=riva[i-1],[xb,zb]=riva[i], d=Math.hypot(xb-xa,zb-za);
    const dx=-(zb-za)/d, dz=(xb-xa)/d;
    // Tre larghezze convergono al piede del capo e crescono verso la spiaggia a destra.
    const punto=(j,x,z,m,y)=>[x+dx*m*Math.min(1,j/6),y,z+dz*m*Math.min(1,j/6)];
    const a=[xa,-.08,za],b=[xb,-.08,zb],as=punto(i-1,xa,za,-1.7,.1),bs=punto(i,xb,zb,-1.7,.1);
    arenile(a,b,bs,as,sabbiaBagnata,sabbiaUmida);
    arenile(as,bs,[xb+2,1.0,-117],[xa+2,1.0,-117],sabbiaUmida,sabbiaAsciutta);
    const fondale=quad(a,b,punto(i,xb,zb,11,-.023),punto(i-1,xa,za,11,-.023));
    const pos=fondale.attributes.position, colori=[];
    for(let k=0;k<pos.count;k++){
      const distanza=(pos.getX(k)-xa)*dx+(pos.getZ(k)-za)*dz;
      const col=chiaro.clone().lerp(profondo,Math.min(1,Math.max(0,distanza/(11*Math.min(1,i/6)))));
      colori.push(col.r,col.g,col.b);
    }
    fondale.setAttribute('color',new THREE.Float32BufferAttribute(colori,3)); extra.push(parte(fondale,TIPI_DINTORNI.mare));
  }
  // Ombra dei pini e chioschi bassi arretrati. Alcuni alberi delle barche sono visibili sul fondo.
  for(const [x,z] of [[8,-111],[32,-106],[37,-104],[46,-102],[50,-104],[62,-94],[68,-92],[78,-79],[81,-81],[90,-60],[94,-59]]){
    const altezza=1.55+rumore(x)*1.8;
    trave(c,[x,.4,z],[x+.26,altezza,z-.17],.14,.11,0x897965,'legno');
    if(x===37||x===78){
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;
        trave(c,[x+.26,altezza,z-.17],[x+Math.cos(a)*1.02,altezza-.37,z+Math.sin(a)*1.02],.10,.15,0x748156);
      }
    }else{
      const chioma=new THREE.IcosahedronGeometry(1,0);chioma.scale(1.05+rumore(x)*.32,.68+rumore(x+12)*.4,1);
      chioma.rotateY(x);chioma.translate(x+.16,altezza,z);c.muro(chioma,'pietra',0x727d5d);
    }
  }
  for(const [x,z] of [[48,-96],[74,-84]]){
    solido(c,x,1.2,z,4.7,1.9,2.1,0xe3e1cf);solido(c,x,2.23,z,5.4,.16,2.8,0xf3edda);
  }
  for(const [x,z] of [[-13,-104],[-10,-102],[3,-102]]) trave(c,[x,0,z],[x+.07,3.6,z],.085,.10,0x9ca5a0);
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
  {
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
  if(id==='scandone'){
    dipingiScandone(x);dipingiGradinateCoperte(x,id);return c;
  }
  if(id==='bianchi'){dipingiBianchi(x);return c;}
  if(id==='monumentale'){
    dipingiMonumentale(x);dipingiGradinateCoperte(x,id);return c;
  }
  if(['foro-italico','sciorba'].includes(id)){
    const [rx,ry,w,h]=SOFFITTO;
    x.fillStyle=id==='foro-italico'?'#d8d1c5':'#c4cdca'; x.fillRect(rx,ry,w,h);
    for(let i=0;i<w;i+=id==='foro-italico'?253:65){
      x.fillStyle='rgba(77,81,75,.22)'; x.fillRect(rx+i,ry,2,h);
    }
  }
  if(id==='foro-italico'){
    dipingiVetriForo(x); dipingiPavimentoForo(x,VETRI);
    x.fillStyle=BASE_FREGIO;x.fillRect(0,345,2048,236);
  }else{
    finestre(x,VETRI,16,{telaio:'#a5b1ad',vetro:'#92bbc2',cielo:'#e1eded',montanti:2});
    const sedile='#7998ac';
    folla(x,TRIBUNA,{righe:10,sedile,seme:17,densita:.64,maglie:['#31526d','#c3c6b8','#a78872','#adb6a6','#9a7660']});
  }
  if(['stadio-roma','sciorba','su-siccu'].includes(id)) paesaggio(x,id);
  return c;
}
const caricaPoetto=caricatoreImmagineAtlante(fotoPoetto);
const caricaFregioForo=caricatoreImmagineAtlante(foroFregio);
export function creaPiscinaItaliana(scene,id,PX,PZ,tempo){
  const c={...costruttore(CELLE),PX,PZ}, extra=[];
  const tetto=COSTRUISCI_PISCINA[id](c,extra);
  c.cielo();
  const impianto=creaDintorniDa(scene,PX,PZ,tempo,{
    parti:[...c.parti(),...extra],lontano:dipingiAtlante(id),tetto,mareAperto:id==='sella',
    campoLibero:['foro-italico','bianchi','monumentale','scandone'].includes(id),
    vicino:atlanteVicino(CELLE,{
      pietra:intonaco('#edebe6',13),ceramica:piastrelle('#efece4','#c0bbb2',32,25),
      metallo:lamiera('#eff0ee','#d7ddda'),legno:tavolePontile,
    }),nome:'Impianto — '+nomeImpianto(id),
  });
  if(id==='sella') impianto.userData.panoramaPronto=caricaPoetto(impianto.material.map,SFONDO);
  if(id==='foro-italico'){
    ombreForo(impianto.material);
    const mappa=impianto.material.map;
    impianto.userData.panoramaPronto=caricaFregioForo(mappa,FACCIATA).then(caricata=>{
      if(caricata) estraiFigureForo(mappa);
      return caricata;
    });
  }
  return impianto;
}
