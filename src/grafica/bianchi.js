// Centro federale Bruno Bianchi. La partita occupa la metà di vasca a destra
// del pontone. L’altra metà e la zona tuffi restano visibili dal bordo.
import { quad, scatola, pavimento } from './impianti-sale.js';
import { hashDintorni as rumore } from './dintorni.js';

const X0=-46, X1=24, NORD=-25.5, SUD=18.0, H=11.6, BORDO=.32;
const OBLO=[3,3,2042,348], VASCA=[3,360,1226,252], SERVIZI=[1240,360,802,252];
const TETTO=[3,620,960,217], TRALICCIO=[976,620,703,180], PIASTRE=[1690,620,351,217];
const CENTRI=[-36.5,-28.3,-20.1,-11.9,-3.7,4.5,12.7];
const QUOTA_OBLO=7.65, RAGGIO_OBLO=1.86;
export const PARETE_BIANCHI=Object.freeze({
  piano:SUD, centro:(X0+X1)/2, mezzaLarghezza:(X1-X0)/2, base:BORDO, colmo:H, rettangolo:OBLO,
});

function superficie(c,punti,zona,tinta=0xffffff){
  c.dipinto(quad(...punti),zona,tinta);
}
function lastra(c,x,y,z,w,h,d,colore,materiale='pietra'){
  scatola(c,w,h,d,x,y,z,materiale,colore,2);
}
function muro(c,x0,x1,z,y0,y1,zona){
  superficie(c,[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],zona);
}
function piano(c,x0,x1,z0,z1,y,zona){
  superficie(c,[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],zona);
}
function chiusura(c,x,z0,z1,y0,y1,zona){
  superficie(c,[[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]],zona);
}
export function bianchi(c){
  pavimento(c,c.PX,c.PZ,[-X0,NORD,SUD+2.3],'ceramica',0xd1cdc2,1.6);
  muro(c,X0,X1,SUD,BORDO,H,OBLO);
  muro(c,X0,X1,NORD,BORDO,H,PIASTRE);
  chiusura(c,X1,NORD,SUD,BORDO,H,PIASTRE);
  chiusura(c,X0,NORD,SUD,BORDO,H,SERVIZI);

  // La fascia galleggiante bianca attraversa l'intera vecchia vasca da 50 m.
  // Le corsie di nuoto appartengono solo alla metà di allenamento.
  const largo=c.PZ;
  piano(c,-40.7,-c.PX-.42,-largo,largo,BORDO+.008,VASCA);
  lastra(c,-c.PX-.22,.39,0,.62,.22,2*largo+.22,0xe7e6dd);
  for(const z of [-largo,largo])lastra(c,-28,.385,z,26,.12,.17,0xe1e1dc);
  lastra(c,-40.85,.38,0,.21,.13,2*largo,0xe5e4d7);

  // Zona dei tuffi oltre il divisorio, sotto i grandi impianti sospesi.
  const tx=-41.7, tz=-8.0;
  lastra(c,tx,3.55,tz,1.22,7.05,1.60,0xb7c1bd);
  for(const [quota,lunghezza] of [[3,2.0],[5,2.6],[7,2.85]]){
    lastra(c,tx+lunghezza*.35,quota,tz,lunghezza,.23,1.7,0xbfd2d2);
    for(const z of [tz-.76,tz+.76])
      lastra(c,tx+.06,quota+.62,z,1.4,.065,.065,0x697778,'metallo');
  }
  for(const z of [4.1,7.3])lastra(c,-40.75,1,z,2.8,.12,.48,0x739c99);
  // Copertura scura a lastre nervate. I tubi e le passerelle tecniche
  // sono appesi sotto il solaio e rimangono leggibili dalla tribuna.
  piano(c,X0,X1,NORD,SUD,H+.15,TETTO);
  for(let x=X0+3;x<X1;x+=8.2){
    lastra(c,x,H-.30,(NORD+SUD)/2,.40,.65,SUD-NORD,0x536064,'metallo');
    chiusura(c,x+.1,NORD,SUD,H-1.42,H-.59,TRALICCIO);
    for(const z of [-14.5,2.7,11.3])lastra(c,x-.40,H-.88,z,.61,.09,.19,0xf6e4b7);
  }
  for(const z of [-13.9,8.0])lastra(c,(X0+X1)/2,H-1.27,z,X1-X0,.50,.92,0x727d7b,'metallo');
  lastra(c,-23.9,H-1.6,-.6,30,.14,.15,0x657176,'metallo');
  return H;
}

function coloreZona(x,zona,colore){
  x.fillStyle=colore;x.fillRect(...zona);
}
function tratto(x,x1,y1,x2,y2,colore,spessore){
  x.strokeStyle=colore;x.lineWidth=spessore;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();
}
function dipingiOblo(x){
  const [a,b,w,h]=OBLO;
  const g=x.createLinearGradient(0,b,0,b+h);
  g.addColorStop(0,'#93968a');g.addColorStop(.24,'#c7c7af');g.addColorStop(.70,'#ded9bf');g.addColorStop(1,'#c1c3ba');
  x.fillStyle=g;x.fillRect(a,b,w,h);
  const scalaX=w/(X1-X0),scalaY=h/(H-BORDO);
  // La vista dalla vasca guarda +z. L'est positivo si trova a sinistra nella texture.
  for(const cx of CENTRI){
    const px=a+(X1-cx)*scalaX, py=b+(H-QUOTA_OBLO)*scalaY;
    x.save();x.translate(px,py);x.scale(scalaX,scalaY);
    const disco=(r,colore)=>{x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.fillStyle=colore;x.fill();};
    const strombatura=x.createLinearGradient(-1.3,-1.7,1.3,1.7);
    strombatura.addColorStop(0,'#73776d');strombatura.addColorStop(.42,'#868c81');
    strombatura.addColorStop(.72,'#b4b6a6');strombatura.addColorStop(1,'#e1ddc2');
    disco(RAGGIO_OBLO+.16,strombatura);
    const cielo=x.createLinearGradient(0,-RAGGIO_OBLO,0,RAGGIO_OBLO);
    cielo.addColorStop(0,'#f5f8ee');cielo.addColorStop(.47,'#e4f2f4');cielo.addColorStop(1,'#c7e0e0');
    disco(RAGGIO_OBLO,cielo);
    x.beginPath();x.arc(0,0,RAGGIO_OBLO,0,2*Math.PI);x.clip();
    const ombra=x.createRadialGradient(.08,.13,1.42,.08,.13,2.01);
    ombra.addColorStop(0,'rgba(66,78,76,0)');ombra.addColorStop(1,'rgba(65,75,72,.54)');
    disco(RAGGIO_OBLO,ombra);
    for(const q of [-1,0,1])tratto(x,q*.90,-2,q*.90,2,'#acbabb',.032);
    for(const q of [-.65,.52])tratto(x,-2,q,2,q,'#b3c2c0',.032);
    x.restore();
  }
  x.fillStyle='#b9bcae';x.fillRect(a,b+h*.71,w,2);
  for(let i=0;i<13;i++){
    const u=a+41+i*154;
    x.fillStyle='#a5afa7';x.fillRect(u,b+h*.82,33,5);
    for(let j=0;j<4;j++)tratto(x,u+5+j*7,b+h*.82,u+5+j*7,b+h*.82+5,'#c8caba',1);
  }
}
function dipingiAcquaAllenamento(x){
  const [a,b,w,h]=VASCA;
  // La mappatura del piano ha u in -x e v in +z.
  x.save();x.beginPath();x.rect(...VASCA);x.clip();
  const g=x.createLinearGradient(a,b,a+w,b+h);
  g.addColorStop(0,'#5caec1');g.addColorStop(.52,'#389eb9');g.addColorStop(1,'#6fb9c9');
  x.fillStyle=g;x.fillRect(a,b,w,h);
  for(let j=0;j<8;j++){
    const y=b+(j+.5)*h/8;
    tratto(x,a+20,y,a+w-20,y,'#275e82',2.4);
    for(const p of [a+20,a+w-20])tratto(x,p,y-4,p,y+4,'#275e82',2);
  }
  for(let j=1;j<8;j++){
    const y=b+j*h/8;
    tratto(x,a,y,w+a,y,'#397792',1.25);
    for(let i=0;i<w;i+=16){
      x.fillStyle=(i<75||i>w-75)?'#ad5551':(j%3===0?'#d4c589':'#6aa8bc');
      x.fillRect(a+i,y-1.25,8,2.0);
    }
  }
  x.lineWidth=1;
  for(let j=0;j<32;j++){
    x.strokeStyle='rgba(194,230,226,.20)';x.beginPath();
    for(let i=0;i<=w;i+=6){
      const y=b+j*8+3*Math.sin(i*.022+j*1.1)+1.2*Math.sin(i*.084+j);
      if(i===0)x.moveTo(a+i,y);else x.lineTo(a+i,y);
    }
    x.stroke();
  }
  x.restore();
}
export function dipingiBianchi(x){
  dipingiOblo(x);
  dipingiAcquaAllenamento(x);
  const [a,b,w,h]=SERVIZI;
  coloreZona(x,SERVIZI,'#bcbdb3');
  x.fillStyle='#9da097';x.fillRect(a,b,w,h*.28);
  // Tratto di rivestimento scuro accanto alla parte vetrata della zona tuffi.
  for(let i=0;i<37;i++)for(let j=0;j<37;j++){
    const k=65+Math.round(rumore(i*503+j*43)*63);
    x.fillStyle='rgb('+k+','+(k-2)+','+(k+2)+')';
    x.fillRect(a+i*w*.26/37,b+j*h/37,w*.26/37+1,h/37+1);
  }
  for(let i=0;i<10;i++){
    const px=a+w*.29+i*w*.069;
    x.fillStyle='#465960';x.fillRect(px,b+h*.39,w*.064,h*.43);
    x.fillStyle=i%3?'#a6c2c2':'#809ca6';x.fillRect(px+1,b+h*.42,w*.061,h*.15);
    x.fillStyle='#707f82';x.fillRect(px+1,b+h*.60,w*.061,h*.17);
  }
  coloreZona(x,TETTO,'#454e52');
  for(let i=0;i<TETTO[2];i+=8)tratto(x,TETTO[0]+i,TETTO[1],TETTO[0]+i,TETTO[1]+TETTO[3],'#303a3e',2);
  const [u,v,l,d]=TRALICCIO;
  x.clearRect(u-2,v-2,l+4,d+4);
  for(const yy of [v+8,v+d-8])tratto(x,u,yy,u+l,yy,'#7c8582',10);
  for(let i=0;i<14;i++){
    const x0=u+i*l/14,x1=x0+l/14;
    tratto(x,x0,i%2?v+8:v+d-8,x1,i%2?v+d-8:v+8,'#79827e',5);
  }
  coloreZona(x,PIASTRE,'#c8cabd');
  for(let i=0;i<PIASTRE[2];i+=35)tratto(x,PIASTRE[0]+i,PIASTRE[1],PIASTRE[0]+i,PIASTRE[1]+PIASTRE[3],'#bfc4b7',1);
}
