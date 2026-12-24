// Icona dell'app (v1.79): il giocatore del gioco nella posa del tiro fino al costume (dalla foto di Ale, che resta fuori dal progetto),
// con la fascia del titolo dell'illustrazione approvata nella v1.10. Nessuna generazione o servizio esterno.
// L'atleta è il modello 3D su fondo trasparente (dati-sorgente/icone/waterpolo7-tiro-atleta.png).
// Uso: npm run icone-pwa [-- <cartella>]: senza cartella scrive in public/pwa
import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const radice=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), uscita=path.resolve(process.argv[2]||path.join(radice,'public/pwa'));
const dati=async n=>'data:image/png;base64,'+(await readFile(path.join(radice,'dati-sorgente/icone',n))).toString('base64');
const [atleta,titolo]=await Promise.all([dati('waterpolo7-tiro-atleta.png'),dati('waterpolo7-approvata.png')]);
await mkdir(uscita,{recursive:true});
const browser=await chromium.launch();
try{
  const page=await browser.newPage({deviceScaleFactor:1});
  await page.evaluate(async({atleta,titolo})=>{
    const carica=async s=>{const i=new Image();i.src=s;await i.decode();return i;}, A=await carica(atleta), T=await carica(titolo), L=1024;
    const tela=(l=L)=>{const c=document.createElement('canvas');c.width=c.height=l;return [c,c.getContext('2d')];};
    let seme=7;const caso=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return seme/4294967296;};
    // fondo: blu dell'illustrazione, più chiaro dietro l'atleta, con fasci di luce in diagonale
    const [F,f]=tela();
    let g=f.createRadialGradient(560,420,60,540,480,820);g.addColorStop(0,'#1b6fc9');g.addColorStop(.42,'#0b3f8c');g.addColorStop(1,'#03143a');f.fillStyle=g;f.fillRect(0,0,L,L);
    f.save();f.globalCompositeOperation='screen';f.filter='blur(16px)';f.translate(620,-80);f.rotate(.62);
    for(const [x,w,a] of [[-360,60,.10],[-190,110,.13],[10,46,.12],[150,140,.10],[360,70,.14],[520,40,.10]]){f.fillStyle=`rgba(120,200,255,${a})`;f.fillRect(x,-400,w,1700);}f.restore();
    // primo piano: atleta, acqua che si alza attorno al costume, titolo
    const [P,p]=tela(), K=.58, ox=-30, oy=-26, acqua=758;
    const [B,b]=tela();b.drawImage(A,ox,oy,A.width*K,A.height*K);
    b.globalCompositeOperation='destination-out';g=b.createLinearGradient(0,acqua-12,0,acqua+34);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');b.fillStyle=g;b.fillRect(0,acqua-12,L,L);
    p.save();p.shadowColor='rgba(90,205,255,.75)';p.shadowBlur=34;p.drawImage(B,0,0);p.restore();p.save();p.filter='saturate(1.12) contrast(1.06)';p.drawImage(B,0,0);p.restore();
    const goccia=(x,y,r,a)=>{const q=p.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.45,`rgba(150,228,255,${a*.85})`);q.addColorStop(1,`rgba(40,150,230,${a*.12})`);p.fillStyle=q;p.beginPath();p.arc(x,y,r,0,7);p.fill();};
    const onda=(y,alto,passo,fase,col,riga)=>{const punti=[];for(let x=-20;x<=L+20;x+=8){const d=Math.abs(x-470),vita=Math.exp(-((d-150)**2)/9000);punti.push([x,y-Math.sin(x/passo+fase)*alto-Math.sin(x/(passo*.37)+fase*2)*alto*.5-vita*46*(.7+.3*Math.sin(x/19+fase))]);}
      p.beginPath();punti.forEach(([x,v],i)=>i?p.lineTo(x,v):p.moveTo(x,v));p.lineTo(L+20,L);p.lineTo(-20,L);p.closePath();const q=p.createLinearGradient(0,y-70,0,y+90);q.addColorStop(0,col);q.addColorStop(1,'rgba(4,28,78,0)');p.fillStyle=q;p.fill();
      p.save();p.shadowColor='#4fd2ff';p.shadowBlur=18;p.strokeStyle=riga;p.lineWidth=4;p.lineJoin='round';p.beginPath();punti.forEach(([x,v],i)=>i?p.lineTo(x,v):p.moveTo(x,v));p.stroke();p.restore();};
    onda(acqua+4,9,46,.4,'rgba(70,180,245,.55)','rgba(190,240,255,.75)');onda(acqua+30,11,61,2.1,'rgba(30,120,215,.75)','rgba(225,250,255,.95)');
    // schizzi: due corone ai lati del costume e gocce che cadono dalla palla e dal braccio
    p.save();p.shadowColor='rgba(80,200,255,.9)';p.shadowBlur=10;
    for(const lato of [-1,1])for(let i=0;i<90;i++){const v=caso(),e=caso(),x=470+lato*(118+v*250),y=acqua+14-Math.sin(Math.min(1,v*1.25)*Math.PI)*170*Math.pow(e,.7)-caso()*26;goccia(x,y,2+Math.pow(caso(),3)*11,.55+.45*caso());}
    for(let i=0;i<26;i++){const v=caso();goccia(90+v*300,215+v*60+Math.pow(caso(),1.6)*330,1.8+Math.pow(caso(),2)*6,.5+.4*caso());}p.restore();
    // fascia del titolo dell'illustrazione approvata, sfumata sopra
    const [C,c]=tela();c.drawImage(T,0,0,L,L);c.globalCompositeOperation='destination-in';g=c.createLinearGradient(0,742,0,790);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,L,L);p.drawImage(C,0,0);
    window.__icona=(size,adattiva)=>{const [Q,q]=tela(L);q.drawImage(F,0,0);
      if(adattiva){ // zona sicura Android: cerchio di raggio 40%; il fondo arriva ai bordi, il resto si rimpicciolisce dentro il cerchio
        const [R,r]=tela();r.save();r.beginPath();r.arc(L/2,L/2,L*.392,0,7);r.clip();const s=.645;r.drawImage(P,L*(1-s)/2,L*.175,L*s,L*s);r.restore();r.globalCompositeOperation='destination-in';const v=r.createLinearGradient(0,L*(.175+s*.955),0,L*(.175+s));v.addColorStop(0,'#000');v.addColorStop(1,'rgba(0,0,0,0)');r.fillStyle=v;r.fillRect(0,0,L,L);const w=r.createLinearGradient(L*(1-s)/2,0,L*(1+s)/2,0);w.addColorStop(0,'rgba(0,0,0,0)');w.addColorStop(.09,'#000');w.addColorStop(.91,'#000');w.addColorStop(1,'rgba(0,0,0,0)');r.fillStyle=w;r.fillRect(0,0,L,L);q.fillStyle='#07131d';q.fillRect(0,0,L,L);q.save();q.beginPath();q.arc(L/2,L/2,L*.395,0,7);q.clip();q.drawImage(F,0,0);q.restore();q.drawImage(R,0,0); }
      else q.drawImage(P,0,0);
      let da=Q;for(let l=L;l>size*2;l/=2){const [M,m]=tela(l/2);m.imageSmoothingQuality='high';m.drawImage(da,0,0,l/2,l/2);da=M;}      // a metà alla volta: nitida anche piccola
      const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';x.drawImage(da,0,0,size,size);return c.toDataURL('image/png').split(',')[1];};
  },{atleta,titolo});
  const salva=async(nome,size,adattiva=false)=>writeFile(path.join(uscita,nome),Buffer.from(await page.evaluate(([s,a])=>window.__icona(s,a),[size,adattiva]),'base64'));
  for(const size of [32,192,512])await salva(`waterpolo7-${size}.png`,size);
  await salva('waterpolo7-apple-180.png',180);
  await salva('waterpolo7-maskable-512.png',512,true);
}finally{await browser.close();}
