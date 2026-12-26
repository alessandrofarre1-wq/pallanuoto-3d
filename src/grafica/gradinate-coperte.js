// Gradinate longitudinali delle piscine coperte di Napoli e Torino. Unità in metri e quote dei tre
// ordini occupati coordinate con i GLB in posti-pubblico.js.
import { Shape, ShapeGeometry } from 'three';
import { quad } from './impianti-sale.js';
import { hashDintorni as grana } from './dintorni.js';

const PIETRA=[4,583,2040,40], FRONTE=[4,628,2040,28], FORI=[4,661,2040,28], FORI_SFALSATI=[4,694,2040,28];
const SCALA=[4,728,126,108], BLU=[156,728,900,108], ROSSO=[1090,728,950,108];
const PASSO=.82, DISLIVELLO=.52, FILE=12;
const SETTORI=[[-22,-8.2],[-6.6,6.6],[8.2,22]];

function campione(x,[a,b,w,h],chiaro,scuro){
  const g=x.createLinearGradient(0,b,0,b+h);
  g.addColorStop(0,chiaro);g.addColorStop(1,scuro);x.fillStyle=g;x.fillRect(a-3,b-2,w+6,h+4);
  for(let k=0;k<Math.ceil(w/2);k++){
    x.fillStyle=k%2?'rgba(246,239,218,.26)':'rgba(107,83,59,.18)';
    x.fillRect(a+grana(k+91)*w,b+grana(k+62)*h,1+grana(k)*3,1);
  }
}
function rilievoGradone(x,[a,b,w,h],pedata){
  // In entrambe le UV il bordo alto dell’immagine è l’angolo incassato.
  // La pedata si scurisce davanti all’alzata successiva, l’alzata sotto il naso.
  const ombra=x.createLinearGradient(0,b,0,b+h);
  ombra.addColorStop(0,pedata?'rgba(54,48,41,.37)':'rgba(55,51,48,.43)');
  ombra.addColorStop(pedata?.38:.23,'rgba(77,68,58,.10)');
  ombra.addColorStop(.74,'rgba(80,71,63,0)');
  ombra.addColorStop(1,pedata?'rgba(255,244,218,.36)':'rgba(91,80,68,.10)');
  x.fillStyle=ombra;x.fillRect(a,b,w,h);
  // Ogni lastra prefabbricata occupa 2,4 metri sulla gradinata intera.
  for(let i=1;i<20;i++){
    const sx=a+w*i/20;
    x.fillStyle='rgba(78,70,61,.38)';x.fillRect(sx,b,2,h);
    x.fillStyle='rgba(255,246,225,.35)';x.fillRect(sx+2,b,1,h);
  }
  if(pedata){x.fillStyle='rgba(250,238,215,.53)';x.fillRect(a,b+h-2,w,2);}
}
function postiColorati(x,[a,b,w,h],chiaro,scuro,interaFila=false){
  // Scocche separate da 53 cm. La parte vuota sopra le spalle conserva
  // la trasparenza, anche quando si guarda verso il gradone retrostante.
  x.clearRect(a-2,b-2,w+4,h+4);
  const posti=interaFila?84:12,passo=w/posti;
  for(let i=0;i<posti;i++){
    const centro=(i+.5)*44/posti-22;
    if(interaFila&&Math.abs(Math.abs(centro)-7.4)<.83) continue;
    const sx=a+i*passo+passo*.08, dx=sx+passo*.84;
    const g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,chiaro);g.addColorStop(1,scuro);
    x.fillStyle=g;x.beginPath();x.moveTo(sx+3,b+h);x.lineTo(sx,b+h*.15);
    x.quadraticCurveTo(sx+2,b+1,sx+8,b+1);x.lineTo(dx-8,b+1);x.quadraticCurveTo(dx,b+1,dx,b+h*.16);
    x.lineTo(dx-3,b+h);x.closePath();x.fill();
    x.fillStyle='rgba(36,43,47,.38)';x.fillRect(sx+passo*.16,b+h*.73,passo*.55,3);
  }
}
export function dipingiGradinateCoperte(x,impianto){
  const torino=impianto==='monumentale';
  campione(x,PIETRA,torino?'#ddd7c9':'#d7c3a2',torino?'#c9c4b8':'#c9b392');
  for(const zona of [FRONTE,FORI,FORI_SFALSATI]) campione(x,zona,torino?'#b8b2a7':'#bba583',torino?'#cec9bf':'#c8b392');
  rilievoGradone(x,PIETRA,true);
  for(const zona of [FRONTE,FORI,FORI_SFALSATI]) rilievoGradone(x,zona,false);
  // Piccole bocche rettangolari scure forate nelle alzate, discontinue
  // e sfalsate fra le file come sulle due tribune fotografate.
  for(const [zona,offset] of [[FORI,.18],[FORI_SFALSATI,.68]]){
    const [a,b,w,h]=zona;
    for(let i=0;i<11;i++){
      const u=a+w*(i+offset)/11, y=b+h*.4, larghezza=w*(.008+grana(i+13)*.003);
      x.fillStyle='#ab977b';x.fillRect(u-1,y-1,larghezza+2,h*.33+2);
      x.fillStyle='#514940';x.fillRect(u,y,larghezza,h*.32);
      x.fillStyle='#302f2e';x.fillRect(u,y,larghezza,h*.13);
    }
  }
  campione(x,SCALA,'#d9c8ac','#d4c2a4');
  const [a,b,w,h]=SCALA;
  for(let i=0;i<24;i++){x.fillStyle='#ab977b';x.fillRect(a,b+i*h/24,w,1);}
  if(torino) postiColorati(x,BLU,'#f5f3e9','#d4d1c5',true);
  else{postiColorati(x,BLU,'#4188af','#255575');postiColorati(x,ROSSO,'#ab5954','#83413f');}
}
export function gradinateCoperte(c,impianto){
  const torino=impianto==='monumentale';
  const fronte=c.PZ+5.4, larghezza=24;
  for(const segno of [-1,1]){
    const z=d=>segno*d;
    const pedata=(a,b,h,da,aZ,zona)=>c.dipinto(quad(
      [a,h,z(da)],[b,h,z(da)],[b,h,z(aZ)],[a,h,z(aZ)]),zona);
    const alzata=(a,b,d,min,max,zona)=>c.dipinto(quad(
      [a,min,z(d)],[b,min,z(d)],[b,max,z(d)],[a,max,z(d)]),zona);
    const profilo=new Shape();profilo.moveTo(fronte,.3);
    for(let r=0;r<FILE;r++){
      const da=fronte+r*PASSO,y=.30+(r+1)*DISLIVELLO;
      pedata(-larghezza,larghezza,y,da,da+PASSO,PIETRA);
      const pietraConFori=r%3===0?FORI:r%3===2?FORI_SFALSATI:FRONTE;
      alzata(-larghezza,larghezza,da,y-DISLIVELLO,y,torino?FRONTE:pietraConFori);
      profilo.lineTo(da,y);profilo.lineTo(da+PASSO,y);
      const filaOccupata=r===0||r===3||r===6;
      if(filaOccupata){
        for(const [a,b] of SETTORI){
          pedata(a,b,y+.37,da+.15,da+.74,PIETRA);
          alzata(a,b,da+.15,y,y+.37,FRONTE);
        }
      }
      // A Napoli solo alcuni settori bassi montano le scocche da gara.
      // A Torino le file di seggiolini bianchi attraversano entrambi i lati.
      if(torino||r===1||r===2||r===4){
        const [a,b]=torino?[-22,22]:segno<0?[-21.0,-14.64]:[8.3,14.66];
        const dietro=da+.68, zona=torino||r!==4?BLU:ROSSO;
        const seduta=torino&&filaOccupata?.38:.10;
        c.dipinto(quad([a,y+seduta-.02,z(dietro)],[b,y+seduta-.02,z(dietro)],
          [b,y+seduta+.37,z(dietro+.07)],[a,y+seduta+.37,z(dietro+.07)]),zona);
        pedata(a,b,y+seduta,da+.27,dietro,zona);
      }
    }
    const fine=fronte+FILE*PASSO, alto=.30+FILE*DISLIVELLO;
    profilo.lineTo(fine,.30);profilo.closePath();
    for(const x of [-larghezza,larghezza]){
      const g=new ShapeGeometry(profilo);
      g.rotateY(-segno*Math.PI/2);g.translate(x,0,0);
      if(Math.sign(x)!==-segno){
        const indici=g.index.array;
        for(let i=0;i<indici.length;i+=3) [indici[i+1],indici[i+2]]=[indici[i+2],indici[i+1]];
        g.computeVertexNormals();
      }
      // La fiancata piena segue i denti dei gradoni fino all'ultimo.
      c.muro(g,'pietra',0xd1bb98,2,2,8,6);
    }
    for(const x of [-7.4,7.4]){
      c.dipinto(quad([x-.57,.30+DISLIVELLO+.012,z(fronte)],[x+.57,.30+DISLIVELLO+.012,z(fronte)],
        [x+.57,alto+.012,z(fine)],[x-.57,alto+.012,z(fine)]),SCALA);
    }
  }
}
