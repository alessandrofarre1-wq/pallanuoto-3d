// Felice Scandone, Napoli. L'involucro e le attrezzature sono costruiti in
// metri. Le due facciate dipinte conservano gli stessi assi dei riflessi in acqua.
import * as THREE from 'three';
import { pavimento, quad, scatola } from './impianti-sale.js';

export const TESTATE_SCANDONE=Object.freeze({
  ovest:{x:-28,versoZ:-1,rettangolo:[4,4,1268,302]},
  est:{x:28,versoZ:1,rettangolo:[1280,4,764,302]},
  mezzaLarghezza:28.8, base:.30, gronda:10.45, colmo:13.7, vetriAlti:7.90,
});
const STANZA=TESTATE_SCANDONE;
const COPERTURA=[4,323,1212,242], LATO=[1228,323,812,136];
const RINGHIERA=[1228,470,812,43], TABELLONE=[1228,524,344,41];
const CONDOTTA=[1584,524,456,41];
const seme=(i)=>{const a=Math.imul(Math.floor(i)+37,2654435761);return ((a^(a>>>13))>>>0)/4294967296;};

function campione(c,[x,y,w,h],dipingi){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();dipingi(c,w,h);c.restore();
}
function riempi(c,x,y,w,h,colore){c.fillStyle=colore;c.fillRect(x,y,w,h);}
function linea(c,x1,y1,x2,y2,colore,spessore){
  c.strokeStyle=colore;c.lineWidth=spessore;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
}
function fascia(c,y,h,colore){riempi(c,-29,y,58,h,colore);}
function vetri(c,da,a,y,h,n,righe,notte){
  const g=c.createLinearGradient(0,y+h,0,y);
  g.addColorStop(0,notte?'#445762':'#accad4');g.addColorStop(.58,notte?'#5c6e75':'#d8e6e5');
  g.addColorStop(1,notte?'#344951':'#b0c1bb');
  riempi(c,da,y,a-da,h,g);
  c.save();c.beginPath();c.rect(da,y,a-da,h);c.clip();
  // Sagome alla base della vetrata, viste attraverso i montanti. I diversi
  // vetri introducono piccole differenze di luce senza un cielo specchiato.
  c.beginPath();c.moveTo(da,y);
  for(let i=0;i<=128;i++){
    const z=da+(a-da)*i/128;
    const quota=y+h*(.12+.05*Math.sin(i*.18)+.035*Math.sin(i*.47)+.027*seme(i+19));
    c.lineTo(z,quota);
  }
  c.lineTo(a,y);c.closePath();c.fillStyle=notte?'#3e5055':'#94a9a2';c.fill();
  const passo=(a-da)/n;
  for(let i=0;i<n;i++){
    const x=da+i*passo;
    riempi(c,x+.04,y,passo-.08,h,i%3===0?'rgba(246,247,226,.13)':'rgba(57,85,100,.04)');
    riempi(c,x-.049,y,.098,h,notte?'#23333a':'#445962');
    riempi(c,x+.049,y,.048,h,notte?'#657980':'#d2dddd');
  }
  for(const u of righe){
    riempi(c,da,y+h*u,a-da,.086,notte?'#293940':'#53636a');
    riempi(c,da,y+h*u+.085,a-da,.04,notte?'#647479':'#d9e3df');
  }
  c.restore();
}
function dipingiTestata(c,w,h,ovest){
  const {mezzaLarghezza:z,base,gronda,colmo,vetriAlti}=STANZA;
  c.scale(w/(z*2),-h/(colmo-base));c.translate(z,-colmo);
  fascia(c,base,colmo-base,ovest?'#c5c6b8':'#abb3af');
  const fasciaAlta=ovest?'#b59548':'#627476', telaio=ovest?'#cbaa59':'#69797b';
  // Da bordo vasca, i serramenti bassi precedono la galleria in penombra.
  for(let i=0;i<8;i++){
    const sx=-27+i*6.75;
    if(i===1||i===4||i===6){
      riempi(c,sx+.26,.57,6.14,2.75,'#c7c9bd');
      vetri(c,sx+.70,sx+3.75,1.92,.98,2,[],true);
      riempi(c,sx+4.18,.59,1.52,2.08,'#7c8985');
      riempi(c,sx+4.29,.70,1.30,1.86,'#86938b');
      riempi(c,sx+5.23,1.42,.19,.05,'#c5c6b7');
    }else vetri(c,sx+.20,sx+6.53,.61,2.77,4,[.70],true);
    if(i===2||i===5){
      for(const dx of [2.26,3.98])riempi(c,sx+dx,.61,.09,2.13,'#c7c9b9');
      riempi(c,sx+2.26,2.71,1.81,.08,'#c7c9b9');
      riempi(c,sx+3.46,1.53,.26,.045,'#c8d0c3');
    }
    riempi(c,sx,base,.20,3.1,telaio);
  }
  fascia(c,base,.27,'#aaa99d');fascia(c,3.39,.33,ovest?'#c9b477':'#a2aaa4');
  fascia(c,3.77,vetriAlti-3.77,ovest?'#4c5451':'#38474e');
  for(let i=0;i<10;i++){
    const sx=-27+i*5.4;
    vetri(c,sx+.23,sx+5.32,4.0,3.35,2,[.36,.74],true);
    if(ovest){
      // In trasparenza compaiono i rami e le chiome oltre i vetri della galleria.
      c.save();c.beginPath();c.rect(sx+.23,4.02,5.08,3.26);c.clip();
      for(let j=0;j<20;j++){
        const n=i*23+j, cx=sx+seme(48+n*.9)*4.1+.55, cy=4.78+.21*Math.sin((i+1)*1.8)+seme(102+n)*.58;
        c.fillStyle=j%3===0?'rgba(130,152,112,.47)':'rgba(51,76,62,.51)';
        c.beginPath();c.ellipse(cx,cy,.16+seme(n+690)*.30,.16+seme(777+n)*.24,0,0,Math.PI*2);c.fill();
      }
      riempi(c,sx+2.72,4.02,.08,3.28,'#384a49');
      riempi(c,sx+.22,5.12,5.12,.065,'#445654');
      c.restore();
    }
    riempi(c,sx,3.84,.25,3.64,ovest?'#a48143':'#717d77');
    riempi(c,sx+.04,3.91,.068,3.56,ovest?'#ccb16b':'#9da79f');
  }
  fascia(c,7.40,.43,fasciaAlta);fascia(c,7.79,.15,ovest?'#d6bd79':'#bac6c2');
  vetri(c,-z,z,vetriAlti,colmo-vetriAlti,24,[.42,.84],!ovest);
  for(let i=-3;i<=3;i++)riempi(c,i*7.0-.09,vetriAlti,.18,colmo-vetriAlti,ovest?'#47545a':'#34454c');
  for(const s of [-1,1]){
    linea(c,0,colmo-.11,s*z,gronda-.11,'#899492',.16);
    linea(c,0,colmo-.03,s*z,gronda-.03,'#e1e3d8',.09);
  }
}
function dipingiCopertura(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#cbd9dc');g.addColorStop(.57,'#c0d0d5');g.addColorStop(1,'#a8bdc6');
  riempi(c,0,0,w,h,g);
  const passo=w/14;
  for(let i=0;i<14;i++){
    const x=i*passo;
    riempi(c,x,0,passo*.10,h,'rgba(77,104,121,.15)');
    riempi(c,x+passo*.10,0,1.6,h,'#8e9fa8');riempi(c,x+passo*.10+1.6,0,1.4,h,'#deeaeb');
    for(let n=1;n<4;n++)riempi(c,x+passo*.10+n*passo*.24,0,.65,h,'rgba(108,126,133,.48)');
  }
  for(const v of [.18,.51,.84]){
    const y=v*h;
    riempi(c,0,y+1.8,w,1.5,'#8d9da2');riempi(c,0,y-1,w,1.6,'#d7e4e6');
    for(let x=12;x<w;x+=22){
      riempi(c,x-1,y-2.8,13,5.6,'rgba(244,242,212,.45)');
      riempi(c,x,y-1.6,11,3.2,'#fffdf0');
    }
  }
}
function dipingiFiancata(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#aebfc2');g.addColorStop(.21,'#cdd7d3');g.addColorStop(.46,'#dad8cd');g.addColorStop(1,'#b7b6ac');
  riempi(c,0,0,w,h,g);
  for(let i=0;i<14;i++){
    const x=i*w/14,l=w/14;
    riempi(c,x+4,10,l-8,43,i%3===1?'#81979b':'#9eb1b0');
    riempi(c,x+5,11,l-10,15,'rgba(210,223,221,.4)');
    riempi(c,x+5,37,l-9,1.8,'#63777c');riempi(c,x+l*.53,10,1.6,43,'#5c737c');
    riempi(c,x,6,3,h-6,'#d2d3c7');
    if(i%3===1){riempi(c,x+l*.24,64,l*.48,44,'#707a77');riempi(c,x+l*.26,65,l*.44,40,'#778581');}
  }
  riempi(c,0,56,w,3,'#9b9f94');
}
export function dipingiScandone(c){
  campione(c,STANZA.ovest.rettangolo,(x,w,h)=>dipingiTestata(x,w,h,true));
  campione(c,STANZA.est.rettangolo,(x,w,h)=>dipingiTestata(x,w,h,false));
  campione(c,COPERTURA,dipingiCopertura);campione(c,LATO,dipingiFiancata);
  campione(c,RINGHIERA,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    for(const y of [2,17,33])riempi(x,0,y,w,y===2?3:1.75,'#454e4f');
    for(let p=5;p<w;p+=25)riempi(x,p,2,2,h-2,'#555c5b');
  });
  campione(c,TABELLONE,(x,w,h)=>{
    riempi(x,0,0,w,h,'#292d2d');riempi(x,4,3,w-8,h-6,'#161e20');
    for(let col=7;col<w-4;col+=4)for(let y=6;y<h-5;y+=4)riempi(x,col,y,1,1,'#353733');
    for(const u of [.31,.69])riempi(x,w*u,5,1,h-10,'#333b38');
  });
  campione(c,CONDOTTA,(x,w,h)=>{
    const g=x.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#c1cbc7'],[.18,'#d9ded5'],[.43,'#f1f1e7'],[.62,'#ebece1'],[.87,'#a4b2b1'],[1,'#c1cbc7']])g.addColorStop(p,col);
    riempi(x,0,0,w,h,g);
    for(let i=0;i<10;i++){riempi(x,i*w/10,0,2,h,'#abb8b4');riempi(x,i*w/10+2,0,1,h,'#e7e9e1');}
  });
}

function altezzaTetto(z){
  return STANZA.colmo-(STANZA.colmo-STANZA.gronda)*Math.abs(z)/STANZA.mezzaLarghezza;
}
function parete(c,x1,z1,x2,z2,y1,y2,area,colore){
  c.dipinto(quad([x1,y1,z1],[x2,y1,z2],[x2,y2,z2],[x1,y2,z1]),area,colore);
}
function facciata(c,f){
  const {mezzaLarghezza:z,colmo,base}=STANZA;
  for(const [za,zb] of [[-z,0],[0,z]]){
    const g=quad([f.x,base,za],[f.x,base,zb],[f.x,altezzaTetto(zb),zb],[f.x,altezzaTetto(za),za]);
    const pos=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<pos.count;i++)uv.setXY(i,.5+f.versoZ*pos.getZ(i)/(2*z),(pos.getY(i)-base)/(colmo-base));
    c.dipinto(g,f.rettangolo);
  }
}
function scat(c,x,y,z,w,h,d,colore,materiale='metallo'){
  scatola(c,w,h,d,x,y,z,materiale,colore,2);
}
function galleria(c,f,principale){
  const s=-Math.sign(f.x), xb=f.x+s*.9, fronte=f.x+s*1.72;
  scat(c,xb,3.79,0,1.8,.22,53.8,principale?0xc2b88b:0xafb6b0,'pietra');
  scat(c,fronte,3.84,0,.12,.17,53.9,principale?0xab954e:0x899593);
  parete(c,fronte+s*.02,-26.85,fronte+s*.02,26.85,3.94,4.96,RINGHIERA);
  for(const z of [-19.5,-9.6,9.6,19.5])scat(c,xb,2.10,z,.32,3.05,.34,0xd1cec0,'pietra');
  if(!principale)return;
  for(let i=0;i<=10;i++)scat(c,f.x+s*.14,5.59,-26.92+i*5.4,.22,3.54,.18,0xaf924b,'legno');
  scat(c,f.x+s*.11,7.64,0,.24,.35,54.15,0xc0a259,'legno');
  // Il pannello segnapunti è attaccato alla balconata e aggetta in vasca.
  // Il display a matrice resta spento sul modellino architettonico.
  const xt=fronte+s*.32;
  scat(c,xt,4.64,0,.50,1.47,6.8,0x353c3c);
  parete(c,xt+s*.255,-3.28,xt+s*.255,3.28,3.97,5.3,TABELLONE);
  for(const z of [-2.4,2.4])scat(c,xt-.18,5.68,z,.07,.63,.07,0x64716e);
}
function falda(c,z0,z1){
  const a=STANZA.ovest.x,b=STANZA.est.x;
  c.dipinto(quad([a,altezzaTetto(z0),z0],[b,altezzaTetto(z0),z0],[b,altezzaTetto(z1),z1],[a,altezzaTetto(z1),z1]),COPERTURA);
  // Pannelli e luminari nell'atlante, ma i giunti principali hanno spessore.
  for(let x=-24;x<=24;x+=8){
    const y0=altezzaTetto(z0)-.044,y1=altezzaTetto(z1)-.044;
    c.dipinto(quad([x-.056,y0,z0],[x+.056,y0,z0],[x+.056,y1,z1],[x-.056,y1,z1]),COPERTURA,0xb8c3c6);
  }
}
function condotta(c,z){
  const y=altezzaTetto(z)-.77, r=.37, g=new THREE.CylinderGeometry(r,r,55.8,12,1,true);
  g.rotateZ(Math.PI/2); g.translate(0,y,z);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++){const u=uv.getX(i);uv.setXY(i,uv.getY(i),u);}
  c.dipinto(g,CONDOTTA);
  for(const x of [-21,-7,7,21]){
    scat(c,x,y+.51,z,.07,.48,.12,0xaab5b4);
  }
}
export function architetturaScandone(c){
  const z=STANZA.mezzaLarghezza;
  pavimento(c,c.PX,c.PZ,[28,-z,z],'pietra',0xd1cec2,2);
  facciata(c,STANZA.ovest);facciata(c,STANZA.est);
  galleria(c,STANZA.ovest,true);galleria(c,STANZA.est,false);
  for(const s of [-1,1]){
    parete(c,-28,s*z,28,s*z,.3,STANZA.gronda,LATO);
    falda(c,0,s*z);condotta(c,s*17.6);
  }
  return 12;
}
