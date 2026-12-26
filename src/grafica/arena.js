// Arena statica: un atlante, una mesh. Le porte hanno un telaio e una rete ciascuna.
// Nessun modello ad alta risoluzione viene caricato durante la partita.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GH, GW, HL, HW, LARGHEZZA_POZZETTO, rndGrafica } from '../costanti.js';
import { sottAcqua } from './sottacqua.js';
import { ombraPensilina } from './ombra-pensilina.js';
import { CIMASA, GRIGLIA, QUOTA_PIANO_VASCA } from './profilo-bordo.js';
import { PANCA, xSedia } from './riserve-panchina.js';

const Y=new THREE.Vector3(0,1,0);
// Esponente del riflesso e intensità rispetto allo speculare comune: cemento e
// tessuti opachi, scocche satinate, acciaio con un riflesso più stretto e misurato.
// La finitura segue la tessera: nessuna texture o suddivisione della mesh in più.
const FINITURE_ARENA={
  bordo:[14,.28], cimasa:[30,.62], griglia:[34,.80], cemento:[5,.07],
  parapetto:[22,.38], pubblico0:[4,.025], pubblico1:[4,.025], accesso:[12,.18],
  acciaio:[58,1.50], scuro:[12,.20], schermo:[42,.70], giallo:[14,.25],
  teli:[4,.035], tappeto:[3,.045], seduta:[34,.90], schienale:[34,.90], tavolo:[18,.35],
  ufficiale:[5,.06], pelle:[14,.25], scala:[8,.13], cartelloni:[16,.28],
};
function unisci(pezzi){
  const g=mergeGeometries(pezzi); pezzi.forEach(p=>p.dispose()); return g;
}
function trasforma(g,x,y,z,rx=0,ry=0,rz=0){
  if(g.index){ const n=g.toNonIndexed(); g.dispose(); g=n; }
  const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1));
  return g.applyMatrix4(m);
}
function colora(g,colore){
  const c=new THREE.Color(colore), a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3){ a[i]=c.r; a[i+1]=c.g; a[i+2]=c.b; }
  g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g;
}
function tela(w,h,disegna){
  const c=document.createElement('canvas'); c.width=w; c.height=h; disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}

// v1.14 (Ale: «gli striscioni vanno resi anonimi dal punto di vista geografico. Quella piscina non è un luogo»): niente nomi di città
// Impaginazione sulle proporzioni del pannello installato, comprese le
// testate corte che mostrano metà striscia. Le onde collegano le campate.
// v1.47: i colori cambiano con l'impianto (grafica/impianti.js), i testi restano gli stessi; questa è la tavolozza di sempre.
export const TAVOLOZZA_CARTELLONI=Object.freeze({ scuro:['#152b46','#24485f'], chiaro:['#185467','#0c394f'],
  onde:['#34788a','#489995','#a8c9b9'], testo:'#e8f0e9', testoChiaro:'#e8f0e9', filo:'#b8cdbf', fuga:'#0c2739' });
function dipingiCartelloni(x,t){
    x.save(); x.translate(0,768);x.scale(1024/3072,256/96);
    for(let i=0;i<4;i++){
      x.save();x.translate(i*768,0);x.beginPath();x.rect(0,0,768,96);x.clip();
      const azzurro=i%2===1, pannello=x.createLinearGradient(0,0,768,96);
      pannello.addColorStop(0,azzurro?t.chiaro[0]:t.scuro[0]);
      pannello.addColorStop(1,azzurro?t.chiaro[1]:t.scuro[1]);
      x.fillStyle=pannello;x.fillRect(0,0,768,96);
      for(let onda=0;onda<3;onda++){
        const quota=onda*16;
        x.strokeStyle=t.onde[onda];x.lineWidth=7-onda*2;
        x.beginPath();x.moveTo(440,118+quota);
        x.bezierCurveTo(567,101+quota,626,-44+quota,793,8+quota);x.stroke();
      }
      x.fillStyle=azzurro?t.testoChiaro:t.testo;x.font=azzurro?'600 38px sans-serif':'italic bold 52px sans-serif';
      x.textAlign='left';x.textBaseline='middle';x.fillText(azzurro?'FAIR PLAY':'WATERPOLO 7',58,48);
      x.fillStyle=t.filo;x.fillRect(0,0,768,2);x.fillStyle=t.fuga;x.fillRect(764,0,4,96);
      x.restore();
    }
    x.restore();
}

// Tutte le superfici dell'arena, compreso il pubblico ritagliato, condividono 1024².
function atlanteArena(pubblicoPacchetto){
  const celle={};
  const tex=tela(1024,1024,x=>{
    function cella(nome,c,r,disegna){
      const a=c*256, b=r*256; celle[nome]=[a+2,b+2,252,252];
      x.save(); x.translate(a,b); x.beginPath(); x.rect(0,0,256,256); x.clip(); disegna(); x.restore();
    }
    cella('bordo',0,0,()=>{
      // Lastre chiare: fuga incassata, labbro verso il sole e pietra puntinata.
      x.fillStyle='#899c9e'; x.fillRect(0,0,256,256);
      const lastre=['#c4c0af','#c9c6b7','#c0bfae','#c7c5b6'];
      for(let r=0;r<4;r++) for(let c=0;c<4;c++){
        const sx=c*64, sy=r*64;
        x.fillStyle=lastre[(c*3+r*r)%4]; x.fillRect(sx+1,sy+1,62,62);
        // Spazzolatura della pietra e piccole inclusioni lungo la venatura.
        // Continuiamo a campionare un solo colore dall’atlante anche sul telefono.
        const striatura=x.createLinearGradient(sx,sy+64,sx+64,sy);
        striatura.addColorStop(0,'rgba(118,109,91,.18)');
        striatura.addColorStop(.53,'rgba(244,239,222,.07)');
        striatura.addColorStop(1,'rgba(244,239,222,.23)');
        x.fillStyle=striatura;x.fillRect(sx+1,sy+1,62,62);
        for(let v=0;v<9;v++){
          const u=(v*19+c*5+r*13)%49, h=(v*13+c*11+r*7)%57;
          x.fillStyle=v%3?'rgba(152,140,119,.30)':'rgba(242,236,215,.54)';
          x.fillRect(sx+u+4,sy+h+3,4+v%6,1);
        }
        x.fillStyle='rgba(255,255,245,.38)'; x.fillRect(sx+1,sy+1,62,1); x.fillRect(sx+1,sy+1,1,62);
        x.fillStyle='rgba(48,73,78,.17)'; x.fillRect(sx+2,sy+62,61,1);
      }
      let grano=1741;
      for(let i=0;i<1150;i++){
        grano=(Math.imul(grano,1664525)+1013904223)>>>0;
        x.fillStyle=i%3?'rgba(246,247,233,.33)':'rgba(51,78,82,.22)';
        x.fillRect(grano>>>24,(grano>>>13)&255,i%4===0?2:1,1);
      }
    });
    cella('cimasa',1,0,()=>{
      x.fillStyle='#f5f4e9'; x.fillRect(0,0,256,256); x.fillStyle='#c1c9c5';
      for(let i=0;i<256;i+=12) x.fillRect(i,0,2,256);
      x.fillStyle='#fffdf2'; x.fillRect(0,0,256,14); x.fillStyle='#aab9ba'; x.fillRect(0,242,256,14);
    });
    cella('griglia',2,0,()=>{
      x.fillStyle='#314d5d'; x.fillRect(0,0,256,256);
      for(let i=0;i<256;i+=16){
        x.fillStyle='#738c96'; x.fillRect(i+2,5,10,246);
        x.fillStyle='#dce4e6'; x.fillRect(i,4,8,248);
        x.fillStyle='#f1f6f3'; x.fillRect(i,5,2,245);
      }
      x.fillStyle='#a5b6bd'; x.fillRect(0,0,256,7); x.fillRect(0,249,256,7);
      x.fillStyle='#eff5f3'; x.fillRect(0,0,256,2); x.fillRect(0,249,256,2);
    });
    cella('cemento',3,0,()=>{
      const calce=x.createLinearGradient(0,0,0,256);
      calce.addColorStop(0,'#c7c9bd');calce.addColorStop(.10,'#b4bcb6');
      calce.addColorStop(.79,'#a4b0ae');calce.addColorStop(1,'#879b9d');
      x.fillStyle=calce; x.fillRect(0,0,256,256);
      x.fillStyle='#d4d4c7'; x.fillRect(0,0,256,5);
      x.fillStyle='#76898c'; x.fillRect(0,250,256,6);
    });
    cella('parapetto',0,1,()=>{
      x.fillStyle='#13364d'; x.fillRect(0,0,256,256); x.fillStyle='#24b7cd'; x.fillRect(0,23,256,14);
      x.fillStyle='#d9eef1'; x.fillRect(0,0,256,9); x.fillStyle='#0d293e'; x.fillRect(0,221,256,35);
      x.strokeStyle='#1c4c63'; x.lineWidth=3; x.strokeRect(2,2,252,252);
    });
    const maglie=['#f2f5f1','#175ba6','#d83949','#f0c946','#20a098','#f2f5f1','#7994bc'];
    for(let v=0;v<2;v++) cella('pubblico'+v,1+v,1,()=>{
      // Silhouette in una sola fila, con vuoti fra i corpi: i gradoni restano visibili.
      for(let i=0;i<24;i++){
        if(rndGrafica()<0.12) continue;
        // La tessera quadrata sarà larga circa dodici volte la sua altezza:
        // le figure sono dipinte strette qui per avere proporzioni normali in 3D.
        const px=5+i*10.8, py=25+rndGrafica()*17, pelle=['#ddaa83','#bd815d','#efc4a1','#80543d'][Math.floor(rndGrafica()*4)];
        x.fillStyle='#143747'; x.fillRect(px-2.4,py+119,1.8,65); x.fillRect(px+0.6,py+119,1.8,65);
        x.fillStyle=maglie[Math.floor(rndGrafica()*maglie.length)];
        x.beginPath(); x.moveTo(px-2.5,py+24); x.lineTo(px+2.5,py+24); x.lineTo(px+2.3,py+125); x.lineTo(px-2.3,py+125); x.fill();
        x.strokeStyle=pelle; x.lineWidth=1.15; x.lineCap='round';
        x.beginPath(); x.moveTo(px-2.4,py+39); x.lineTo(px-3.6,py+102); x.moveTo(px+2.4,py+39); x.lineTo(px+3.6,py+96); x.stroke();
        x.fillStyle=pelle; x.beginPath(); x.ellipse(px,py+3,1.65,18,0,0,Math.PI*2); x.fill();
        x.fillStyle='#30313b'; x.beginPath(); x.ellipse(px,py-10,1.75,7,0,Math.PI,Math.PI*2); x.fill();
      }
    });
    cella('accesso',3,1,()=>{
      // Il cartello occupa solo la fascia alta: le altre sottocelle sono materiali
      // tecnici per i dettagli, senza allargare l'atlante né aggiungere texture.
      x.fillStyle='#13806c'; x.fillRect(0,0,256,80); x.strokeStyle='#e4fff1'; x.lineWidth=5; x.strokeRect(5,5,246,70);
      x.fillStyle='#f1fcf7'; x.font='bold 43px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('USCITA ↑',128,42,225);
      x.fillStyle='#9caeb5'; x.fillRect(0,88,80,76);
      x.fillStyle='#e0e9e8'; x.fillRect(2,90,76,13); x.fillStyle='#55717b'; x.fillRect(2,153,76,9);
      x.strokeStyle='#81979e'; x.lineWidth=1; for(let i=108;i<151;i+=5){x.beginPath();x.moveTo(3,i);x.lineTo(77,i);x.stroke();}
      x.fillStyle='#132e3b'; x.fillRect(88,88,80,76); x.fillStyle='#264853'; x.fillRect(92,92,72,4);
      x.fillStyle='#072f48'; x.fillRect(176,88,80,76); x.fillStyle='#28c4d5'; x.fillRect(180,93,72,5);
      x.fillStyle='#d7faff'; x.font='bold 25px monospace'; x.fillText('25m',216,125); x.fillStyle='#5fb1bf';x.fillRect(184,147,64,3);
      x.fillStyle='#f0cc39'; x.fillRect(0,176,80,80); x.fillStyle='#806e20'; x.fillRect(0,245,80,11);
      x.fillStyle='#e3eae5';x.fillRect(88,176,80,80);x.fillStyle='#c4d0d1';for(let i=188;i<256;i+=18)x.fillRect(89,i,78,3);
      x.fillStyle='#0a698a';x.fillRect(176,176,80,80);x.fillStyle='#1f9aba';for(let i=182;i<256;i+=12)x.fillRect(177,i,78,2);
    });
    celle.accesso=[770,258,252,76];
    celle.acciaio=[770,346,76,72]; celle.scuro=[858,346,76,72]; celle.schermo=[946,346,76,72];
    celle.giallo=[770,434,76,76]; celle.teli=[858,434,76,76]; celle.tappeto=[946,434,76,76];
    cella('seduta',0,2,()=>{
      // Una scocca ritagliata, ripetuta ogni 52 cm: il vuoto fra le sedie resta
      // trasparente, mentre lo schienale e la seduta hanno inclinazioni vere.
      const scocca=(a,b,w,h,r)=>{
        x.beginPath();x.moveTo(a+r,b);x.lineTo(a+w-r,b);x.quadraticCurveTo(a+w,b,a+w,b+r);
        x.lineTo(a+w,b+h-r);x.quadraticCurveTo(a+w,b+h,a+w-r,b+h);x.lineTo(a+r,b+h);
        x.quadraticCurveTo(a,b+h,a,b+h-r);x.lineTo(a,b+r);x.quadraticCurveTo(a,b,a+r,b);x.closePath();
      };
      // Sagoma di una scocca stampata, larga alle spalle e stretta agli attacchi.
      // La tinta di settore viene dal colore dei vertici, la luce chiara dal bordo.
      const guscio=x.createLinearGradient(0,0,235,95);
      guscio.addColorStop(0,'#eff0e9');guscio.addColorStop(.27,'#cbd7d8');
      guscio.addColorStop(.64,'#acbfc2');guscio.addColorStop(1,'#67868d');
      x.fillStyle=guscio;x.strokeStyle='#637e87';x.lineWidth=5;
      x.beginPath();x.moveTo(50,13);x.quadraticCurveTo(128,-3,206,13);
      x.bezierCurveTo(237,17,245,36,239,73);x.lineTo(219,180);
      x.quadraticCurveTo(213,203,220,224);x.quadraticCurveTo(218,244,189,247);
      x.quadraticCurveTo(128,254,67,247);x.quadraticCurveTo(38,244,36,224);
      x.quadraticCurveTo(43,203,37,180);x.lineTo(17,73);
      x.quadraticCurveTo(7,23,50,13);x.closePath();x.fill();x.stroke();
      const invaso=x.createLinearGradient(0,64,0,232);
      invaso.addColorStop(0,'#e1e6e2');invaso.addColorStop(.32,'#c2d0ce');
      invaso.addColorStop(.76,'#79959e');invaso.addColorStop(1,'#c4d2d3');
      x.fillStyle=invaso;x.beginPath();x.moveTo(40,68);
      x.bezierCurveTo(40,116,70,128,64,201);x.quadraticCurveTo(63,229,127,231);
      x.quadraticCurveTo(194,229,192,201);x.bezierCurveTo(186,128,216,116,216,68);
      x.quadraticCurveTo(130,100,40,68);x.fill();
      x.strokeStyle='#eef1e8';x.lineWidth=4;x.beginPath();x.moveTo(40,25);x.quadraticCurveTo(128,6,216,25);x.stroke();
      x.fillStyle='#607c83'; scocca(83,27,90,19,9);x.fill();
      x.save();x.globalCompositeOperation='destination-out';scocca(88,31,80,11,5);x.fill();x.restore();
    });
    if(pubblicoPacchetto){
      // Nel gioco i tifosi sono modelli 3D. Una delle celle delle vecchie
      // sagome può quindi ospitare scocca e mensola, sulla stessa faccia.
      cella('schienale',2,1,()=>{
        x.clearRect(0,0,256,256);
        x.fillStyle='#849395';x.fillRect(115,120,24,124);
        x.fillStyle='#b9c9c8';x.fillRect(115,120,6,123);
        x.fillStyle='#45565c';x.fillRect(133,125,7,118);
        x.fillRect(78,128,100,10);x.fillRect(97,241,61,15);
        x.fillStyle='#adbcbe';x.fillRect(98,239,58,4);
        x.drawImage(x.canvas,0,512,256,256,0,0,256,139);
      });
    }
    cella('tavolo',1,2,()=>{
      x.fillStyle='#f1f0de'; x.fillRect(0,0,256,256); x.fillStyle='#214c63'; x.fillRect(0,90,256,166);
      x.fillStyle='#fff'; x.textAlign='center'; x.font='bold 35px sans-serif'; x.fillText('OFFICIALS',128,169);
      x.fillStyle='#24b7cd'; x.fillRect(0,209,256,12);
    });
    cella('ufficiale',2,2,()=>{
      x.fillStyle='#203a51'; x.fillRect(96,164,25,85); x.fillRect(132,164,25,85);
      x.fillStyle='#f4f6ec'; x.beginPath(); x.moveTo(43,72); x.lineTo(213,72); x.lineTo(177,171); x.lineTo(79,171); x.fill();
      x.strokeStyle='#deb18a'; x.lineWidth=20; x.lineCap='round'; x.beginPath(); x.moveTo(53,87); x.lineTo(21,143); x.moveTo(203,87); x.lineTo(235,139); x.stroke();
      x.fillStyle='#deb18a'; x.beginPath(); x.ellipse(128,43,35,21,0,0,7); x.fill();
      x.fillStyle='#24374a'; x.beginPath(); x.ellipse(128,27,36,9,0,Math.PI,7); x.fill();
      x.fillStyle='#1994a7'; x.fillRect(123,76,10,74); x.fillStyle='#172f41'; x.fillRect(130,111,20,28);
    });
    celle.pelle=[638,552,4,4];
    cella('scala',3,2,()=>{
      x.fillStyle='#a6b6bf'; x.fillRect(0,0,256,256); x.fillStyle='#f5eac0'; x.fillRect(0,0,256,28);
      x.fillStyle='#dce5e8'; x.fillRect(0,28,256,12); x.fillStyle='#728b9e'; x.fillRect(0,220,256,36);
    });
    // Striscia larga: testi leggibili anche dalla regia di partita.
    celle.cartelloni=[2,770,1020,250];
    dipingiCartelloni(x,TAVOLOZZA_CARTELLONI);
  });
  return {tex,celle};
}

// Proiezione ortografica delle strutture fisse sul pavimento. Una sola maschera
// lineare da 512 × 256, preparata all'avvio senza renderizzare di nuovo la scena.
function ombreSulBordo(pezzi,pedate,sedili,mezzoX,mezzoZ){
  const w=512,h=256,c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#777777';
  const punti=[new THREE.Vector2(),new THREE.Vector2(),new THREE.Vector2()];
  for(const g of pezzi){
    const p=g.attributes.position;
    ctx.beginPath();
    for(let i=0;i<p.count;i+=3){
      if(Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))<=.37)continue;
      for(let j=0;j<3;j++){
        const k=i+j,quota=Math.max(0,p.getY(k)-.30);
        punti[j].set((.5+(p.getX(k)+quota/3)/(2*mezzoX))*w,
          (.5+(p.getZ(k)-quota*14/30)/(2*mezzoZ))*h);
      }
      const [a,b,d]=punti;
      // Winding concorde anche per i due lati di un montante.
      const orario=(b.x-a.x)*(d.y-a.y)>(b.y-a.y)*(d.x-a.x);
      const secondo=orario?b:d,terzo=orario?d:b;
      ctx.moveTo(a.x,a.y);ctx.lineTo(secondo.x,secondo.y);ctx.lineTo(terzo.x,terzo.y);ctx.closePath();
    }
    ctx.fill();
  }
  // Sulle gradinate la superficie che riceve l'ombra è la pedata, a quote
  // diverse dal ponte. La stessa maschera contiene le scocche proiettate
  // sulla pedata sottostante, con i corridoi e i posti senza sedia liberi.
  ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/(2*mezzoX),h/(2*mezzoZ));
  for(const pedata of pedate){
    const {min,max}=pedata;
    ctx.save();ctx.beginPath();ctx.rect(min.x,min.z,max.x-min.x,max.z-min.z);ctx.clip();
    ctx.fillStyle='white';ctx.fillRect(min.x,min.z,max.x-min.x,max.z-min.z);
    for(const s of sedili){
      const altezza=s.y-max.y;
      if(altezza<=0||altezza>.72)continue;
      const x=s.x+altezza/3,z=s.z-altezza*14/30;
      if(x<min.x-.4||x>max.x+.4||z<min.z-.4||z>max.z+.4)continue;
      ctx.fillStyle='#d3d3d3';ctx.beginPath();ctx.ellipse(x,z,.32,.24,s.angolo,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#a5a5a5';ctx.beginPath();ctx.ellipse(x,z,.23,.15,s.angolo,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  const mappa=new THREE.CanvasTexture(c);
  mappa.channel=1;
  return mappa;
}

export function creaArena(scene,PX,PZ,{pubblicoPacchetto=false}={}){
  const {tex,celle}=atlanteArena(pubblicoPacchetto), pezzi=[],proiettanoOmbra=[],pedate=[],sedili=[];
  const mezzoX=PX+12,mezzoZ=PZ+16;
  const poltrone=[0x3e718c,0x68a6ab,0x59899e].map(c=>new THREE.Color(c));
  function pezzo(g,cella,x,y,z,rx=0,ry=0,rz=0){
    const piano=g.type==='PlaneGeometry', wP=g.parameters?.width, hP=g.parameters?.height;
    // Ogni elemento della panchina è già una sedia separata. In tribuna una
    // striscia di scocche da 52 cm coincide con i posti in posti-pubblico.js.
    const passoSedile=pubblicoPacchetto&&wP<1?wP:.52;
    const scocca=cella==='seduta'||cella==='schienale';
    g=trasforma(g,x,y,z,rx,ry,rz);
    const [a,b,w,h]=celle[cella], uv=g.attributes.uv, rettangoli=[];
    const finitura=FINITURE_ARENA[cella], finiture=new Float32Array(uv.count*2);
    for(let i=0;i<uv.count;i++){
      let u=uv.getX(i), v=uv.getY(i);
      if(piano&&cella==='bordo'){ u*=wP/2.4; v*=hP/2.4; }
      if(piano&&scocca){
        // Dietro le porte lo schienale verticale e il piano orizzontale
        // hanno gli assi U opposti. Anche l'ultima sedia deve combaciare.
        if(pubblicoPacchetto&&Math.abs(ry)>1)u=1-u;
        u*=wP/passoSedile;
      }
      if(piano&&cella==='tappeto'){u*=wP/1.2;v*=hP/1.2;}
      if(piano&&(cella==='griglia'||cella==='cimasa')){
        if(hP>wP){ const temp=u; u=v; v=temp; }
        u*=Math.max(wP,hP)/(cella==='griglia'?0.45:1.2);
      }
      uv.setXY(i,u,v); rettangoli.push(a/1024,1-(b+h)/1024,w/1024,h/1024);
      finiture[i*2]=finitura[0]; finiture[i*2+1]=finitura[1];
    }
    g.setAttribute('aRettangolo',new THREE.Float32BufferAttribute(rettangoli,4));
    g.setAttribute('aFinitura',new THREE.BufferAttribute(finiture,2));
    const p=g.attributes.position, luce=new Float32Array(p.count*3),uvOmbra=new Float32Array(p.count*2);
    const orizzontale=piano&&Math.abs(rx+Math.PI/2)<.01;
    const pavimento=orizzontale&&y<=.37;
    const pedata=orizzontale&&cella==='cemento'&&y>.4;
    if(pedata){
      g.computeBoundingBox();pedate.push(g.boundingBox);
    }
    if(orizzontale&&cella==='seduta'&&wP>1){
      for(let centro=passoSedile/2;centro<wP;centro+=passoSedile){
        const u=centro-wP/2;
        sedili.push({x:x+Math.cos(rz)*u,y,z:z-Math.sin(rz)*u,angolo:-rz});
      }
    }
    const settore=y>2.9?1:Math.abs(x)>8?0:2, tinta=poltrone[settore];
    const ombraScocca=scocca?new Float32Array(p.count*3):null;
    for(let i=0;i<p.count;i++){
      const px=p.getX(i),py=p.getY(i),pz=p.getZ(i);
      if(pavimento||pedata||orizzontale&&cella==='scala'){
        uvOmbra[2*i]=.5+px/(mezzoX*2);uvOmbra[2*i+1]=.5-pz/(mezzoZ*2);
      }
      const ombra=ombraPensilina(px,py,pz,PZ);
      luce.set([(1-ombra*.34)*(scocca?tinta.r:1),(1-ombra*.29)*(scocca?tinta.g:1),
        (1-ombra*.21)*(scocca?tinta.b:1)],i*3);
      if(scocca) ombraScocca.set([1-ombra*.34,1-ombra*.29,1-ombra*.21],i*3);
    }
    if(scocca) g.userData.scocca={settore,ombra:ombraScocca};
    g.setAttribute('color',new THREE.BufferAttribute(luce,3));
    g.setAttribute('uv1',new THREE.BufferAttribute(uvOmbra,2));
    if(!pavimento&&!cella.startsWith('pubblico'))proiettanoOmbra.push(g);
    pezzi.push(g);
  }
  const scatola=(w,h,d,c,x,y,z,ry=0)=>{
    // Gli appoggi poggiano sul pavimento: la faccia inferiore, invisibile anche
    // nel replay, finanzia scocche delle sedute e attrezzatura a bordo vasca.
    const g=new THREE.BoxGeometry(w,h,d), index=Array.from(g.index.array);
    index.splice(18,6);g.setIndex(index);pezzo(g,c,x,y,z,0,ry);
  };
  const piano=(w,d,c,x,y,z)=>pezzo(new THREE.PlaneGeometry(w,d),c,x,y,z,-Math.PI/2);
  function ufficiale(x,z,seduto=false){
    // Volumi bassi e statici, fusi nell'arena: gli ufficiali restano riconoscibili
    // anche dal retro, senza nuovi modelli o chiamate per ciascuna persona.
    const busto=seduto?1.24:1.43, testa=busto+.32;
    scatola(.35,.42,.23,'cimasa',x,busto,z);
    pezzo(new THREE.SphereGeometry(.115,8,4),'pelle',x,testa,z);
    for(const s of [-1,1]){
      const braccio=new THREE.BoxGeometry(.095,.32,.095);
      pezzo(braccio,'cimasa',x+s*.205,busto-.07,z+(seduto?.08:0),seduto?-.7:0,0,-s*.10);
      pezzo(new THREE.SphereGeometry(.055,5,3),'pelle',x+s*.22,busto-.23,z+(seduto?.18:0));
      if(seduto){
        scatola(.13,.14,.34,'scuro',x+s*.095,.96,z+.10);
        scatola(.12,.45,.13,'scuro',x+s*.095,.67,z+.21);
      }else scatola(.13,.69,.15,'scuro',x+s*.095,.88,z);
      scatola(.14,.09,.25,'scuro',x+s*.095,.365,z+(seduto?.25:.045));
    }
    pezzo(new THREE.PlaneGeometry(.055,.23),'tappeto',x,busto+.005,z+.118);
  }
  // Tre superfici per lato: fronte, smusso e appoggio. La cimasa non è più un foglio sospeso.
  function cimasa(lunghezza,x,z,ry){
    const profilo=CIMASA, pos=[], uv=[];
    for(let i=0;i<profilo.length-1;i++){
      const [za,ya]=profilo[i], [zb,yb]=profilo[i+1], a=-lunghezza/2, b=lunghezza/2;
      pos.push(a,ya,za,b,ya,za,b,yb,zb,a,ya,za,b,yb,zb,a,yb,zb);
      const u=lunghezza/1.2;
      uv.push(0,0.04,u,0.04,u,0.96,0,0.04,u,0.96,0,0.96);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
    pezzo(g,'cimasa',x,0,z,0,ry);
  }
  for(const s of [-1,1]){
    piano(PX*2+14.6,7,'bordo',0,QUOTA_PIANO_VASCA,s*(PZ+3.8));
    piano(7,PZ*2+0.6,'bordo',s*(PX+3.8),QUOTA_PIANO_VASCA,0);
    cimasa(PX*2+0.8,0,s*PZ,s>0?0:Math.PI);
    cimasa(PZ*2,s*PX,0,s*Math.PI/2);
    piano(PX*2+1.1,GRIGLIA.larghezza,'griglia',0,GRIGLIA.quota,s*(PZ+GRIGLIA.centro));
    piano(GRIGLIA.larghezza,PZ*2+0.6,'griglia',s*(PX+GRIGLIA.centro),GRIGLIA.quota,0);
    pezzo(new THREE.PlaneGeometry(PX*2+14.6,0.3),'cemento',0,0.15,s*(PZ+7.3));
    pezzo(new THREE.PlaneGeometry(PZ*2+14.6,0.3),'cemento',s*(PX+7.3),0.15,0,0,Math.PI/2);
  }
  const verticiBordo=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  // Pedata e alzata sono geometria vera; le corsie d'accesso lasciano vuoti nel pubblico.
  const file=8, larghezza=44, fronte=-PZ-5.4, passo=0.82, salita=0.52;
  for(let r=0;r<file;r++){
    const y=0.3+(r+1)*salita, z=fronte-r*passo;
    // Le pose sedute originali hanno le gambe distese davanti alla sedia.
    // Pedate più profonde nelle tre file occupate; la fila vuota davanti
    // resta un passaggio senza sedili, così le scarpe non tagliano lo schienale.
    const spazio=pubblicoPacchetto&&[0,3,6].includes(r)?.52:0;
    piano(larghezza,passo+spazio,'cemento',0,y,z-(passo-spazio)/2);
    pezzo(new THREE.PlaneGeometry(larghezza,salita),'cemento',0,y-salita/2,z+spazio);
    for(const x of [-7.5,7.5]) piano(1.35,passo,'scala',x,y+0.006,z-passo/2);
    for(const [x,w] of [[-15.1,13.8],[0,13.2],[15.1,13.8]]){
      if(pubblicoPacchetto&&[2,5].includes(r))continue;
      piano(w,0.34,'seduta',x,y+(pubblicoPacchetto?.38:.14),z-passo*0.44);
      if(pubblicoPacchetto)pezzo(new THREE.PlaneGeometry(w,.84),'schienale',x,y+.42,z-.54,-.12);
      else pezzo(new THREE.PlaneGeometry(w,.43),'seduta',x,y+.38,z-passo*.76,-.12);
      if(!pubblicoPacchetto)pezzo(new THREE.PlaneGeometry(w,1.06),'pubblico'+(r%2),x,y+0.39,z-passo*0.48);
    }
  }
  for(const [x,w] of [[-15.1,13.8],[0,13.2],[15.1,13.8]]) scatola(w,0.8,0.18,'parapetto',x,0.7,fronte+0.06+(pubblicoPacchetto?.52:0));
  for(const x of [-7.5,7.5]) pezzo(new THREE.PlaneGeometry(1.25,0.35),'accesso',x,4.83,fronte-file*passo+0.09);
  scatola(larghezza,0.7,0.16,'parapetto',0,4.82,fronte-file*passo);
  scatola(larghezza,0.09,0.25,'cimasa',0,5.22,fronte-file*passo);
  const inizioPensilina=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  // Una pensilina arretrata dà scala all'impianto e un profilo riconoscibile
  // alla tribuna. Non copre la vasca né si mette davanti alla regia di gioco.
  {
    const davanti=fronte-2.45, dietro=fronte-file*passo-.35;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([
      -22.4,6.65,davanti,22.4,6.65,davanti,22.4,7.18,dietro,
      -22.4,6.65,davanti,22.4,7.18,dietro,-22.4,7.18,dietro,
    ],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,8,0,8,1,0,0,8,1,0,1],2));g.computeVertexNormals();
    pezzo(g,'cimasa',0,0,0);
    scatola(44.8,.15,.11,'acciaio',0,6.58,davanti);
    scatola(44.8,.18,.12,'acciaio',0,7.08,dietro);
    for(const x of [-22,-7.5,7.5,22]){
      scatola(.14,6.8,.14,'acciaio',x,3.7,dietro);
      const r=new THREE.BoxGeometry(.10,.12,Math.hypot(dietro-davanti,.53));
      pezzo(r,'acciaio',x,6.86,(davanti+dietro)/2,Math.atan2(.53,davanti-dietro));
      const d=new THREE.BoxGeometry(.075,.075,2.1);
      pezzo(d,'acciaio',x,6.2,dietro+.85,-.64);
    }
    // Fascia del bordo coperto, inclinata come la struttura sopra il pubblico.
    pezzo(new THREE.PlaneGeometry(44.8,.32),'parapetto',0,6.52,davanti+.025);
  }
  const finePensilina=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  // Due corrimani continui e montanti negli accessi: i gradini hanno una
  // funzione leggibile e il pubblico non diventa una parete piatta.
  for(const x of [-8.23,8.23]){
    const rail=new THREE.BoxGeometry(0.045,0.045,Math.hypot(file*passo,file*salita));
    pezzo(rail,'acciaio',x,3.0,fronte-file*passo/2,Math.atan2(salita,passo));
    for(let r=0;r<file;r+=2) scatola(.045,.78,.045,'acciaio',x,1.08+r*salita,fronte-r*passo-.35);
  }
  // Parapetti laterali bassi: nessun elemento fra camera e acqua.
  for(const x of [-22,22]){
    const g=new THREE.BoxGeometry(0.12,0.6,Math.hypot(file*passo,file*salita));
    pezzo(g,'parapetto',x,2.72,fronte-file*passo/2,Math.atan2(salita,passo));
    const lato=new THREE.BufferGeometry();
    lato.setAttribute('position',new THREE.Float32BufferAttribute([0,0.3,0,0,0.3+salita,0,0,0.3+file*salita,-file*passo,0,0.3,0,0,0.3+file*salita,-file*passo,0,0.3,-file*passo],3));
    lato.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,0,0,1,1,1,0],2)); lato.computeVertexNormals();
    pezzo(lato,'cemento',x,0,fronte);
  }
  pezzo(new THREE.PlaneGeometry(larghezza,file*salita),'cemento',0,0.3+file*salita/2,fronte-file*passo);
  const fineTribunaNord=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  // Cartelloni in una struttura con copertina, piedini e retro; nessun testo
  // sospeso nell'aria. I pannelli di testata stanno fuori dalla vasca.
  pezzo(new THREE.PlaneGeometry(32,0.96),'cartelloni',0,0.91,-PZ-2.8);
  scatola(32,.06,.16,'acciaio',0,1.42,-PZ-2.84);
  for(const x of [-15,-7.5,0,7.5,15]) scatola(.11,.20,.48,'scuro',x,.4,-PZ-2.98);
  const inizioTestate=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  for(const s of [-1,1]){
    pezzo(new THREE.PlaneGeometry(14.4,.9),'cartelloni',s*(PX+1.35),.87,-1.2,0,-s*Math.PI/2);
    scatola(.15,.05,14.4,'acciaio',s*(PX+1.36),1.35,-1.2);
    for(const z of [-7.5,-1.2,5.1]) scatola(.48,.18,.1,'scuro',s*(PX+1.46),.39,z);
  }
  // Due testate basse, sul pavimento esterno e arretrate rispetto alle porte.
  // Lasciano libera la fascia z>6 verso la camera laterale; nessun nuovo materiale o mesh.
  for(const s of [-1,1]){
    const fronteX=PX+2.8, file=3, passo=0.82, salita=0.34, base=0.34, centroZ=-1.2, larghezza=14.4;
    const profondita=file*passo, retro=fronteX+profondita, alto=base+file*salita;
    scatola(profondita+0.4,0.08,larghezza+0.4,'cemento',s*(fronteX+profondita/2),0.30,centroZ);
    for(let r=0;r<file;r++){
      const y=base+(r+1)*salita, x=fronteX+(r+0.5)*passo;
      const spazio=pubblicoPacchetto&&[0,2].includes(r)?.40:0;
      piano(passo+spazio,larghezza,'cemento',s*(x-spazio/2),y,centroZ);
      pezzo(new THREE.PlaneGeometry(larghezza,salita),'cemento',s*(fronteX+r*passo-spazio),y-salita/2,centroZ,0,-s*Math.PI/2);
      piano(passo,0.9,'scala',s*x,y+0.006,centroZ+larghezza/2-0.7);
      if(pubblicoPacchetto&&r===1)continue;
      const schienale=new THREE.PlaneGeometry(12.9,pubblicoPacchetto?.75:.38);
      pezzo(schienale,pubblicoPacchetto?'schienale':'seduta',s*(x+(pubblicoPacchetto?.15:.18)),y+(pubblicoPacchetto?.375:.29),centroZ-.55,0,-s*Math.PI/2);
      pezzo(new THREE.PlaneGeometry(12.9,.30),'seduta',s*x,y+(pubblicoPacchetto?.38:.12),centroZ-.55,-Math.PI/2,0,s*Math.PI/2);
      if(!pubblicoPacchetto)pezzo(new THREE.PlaneGeometry(13.2,1.1),'pubblico'+(r%2),s*x,y+0.28,centroZ-0.6,0,-s*Math.PI/2);
    }
    scatola(0.12,0.38,larghezza,'parapetto',s*(fronteX-0.04-(pubblicoPacchetto?.40:0)),base+0.19,centroZ);
    scatola(0.12,0.45,larghezza,'parapetto',s*(retro+0.04),alto+0.225,centroZ);
    pezzo(new THREE.PlaneGeometry(larghezza,file*salita),'cemento',s*retro,base+file*salita/2,centroZ,0,s*Math.PI/2);
    // Chiusure a gradini: sotto la tribuna non si vede il vuoto nelle riprese di tre quarti.
    const sagoma=new THREE.Shape(); sagoma.moveTo(0,0);
    for(let r=0;r<file;r++){ sagoma.lineTo(r*passo,(r+1)*salita); sagoma.lineTo((r+1)*passo,(r+1)*salita); }
    sagoma.lineTo(profondita,0); sagoma.closePath();
    for(const z of [centroZ-larghezza/2,centroZ+larghezza/2]){
      const lato=new THREE.ShapeGeometry(sagoma); lato.scale(s,1,1);
      pezzo(lato,'cemento',s*fronteX,base,z);
    }
  }
  const fineTestate=pezzi.reduce((n,g)=>n+g.attributes.position.count,0);
  // Due panchine e tavolo degli ufficiali, fuori dal corridoio lungo la vasca.
  for(const s of [-1,1]){
    const x=s*PANCA.centroX, z=-PZ-PANCA.zDalBordo;
    piano(6.1,1.45,'tappeto',x,.312,z);
    scatola(5.4,.10,.12,'acciaio',x,.67,z);
    // Sei posti divisi: seduta, schienale inclinato e braccioli alle estremità.
    for(let i=0;i<PANCA.posti;i++){
      const sx=xSedia(s,i);
      piano(.72,.59,'seduta',sx,.82,z);
      pezzo(new THREE.PlaneGeometry(.72,.59),'seduta',sx,1.14,z-.3,-.13);
    }
    for(const dx of [-2.1,2.1]) scatola(.12,.44,.52,'acciaio',x+dx,.53,z);
    for(const dx of [-2.65,2.65]) scatola(.055,.07,.58,'acciaio',x+dx,1.02,z-.04);
    // Borsa termica, asciugamani e lavagna tattica, fuori dal passaggio arbitri.
    scatola(.54,.40,.42,'cimasa',x+s*3.14,.52,z-.08);
    scatola(.56,.065,.44,'tappeto',x+s*3.14,.75,z-.08);
    scatola(.58,.13,.35,'teli',x-s*2.03,.90,z+.02);
    pezzo(new THREE.PlaneGeometry(.7,.76),'tavolo',x-s*3.0,1.04,z-.23,-.13);
    scatola(.055,.63,.07,'acciaio',x-s*3.0,.63,z-.36);
  }
  scatola(3.2,0.12,0.82,'cimasa',0,1.02,-PZ-1.7);
  scatola(3.0,0.62,0.10,'tavolo',0,0.69,-PZ-1.27);
  for(const x of [-1.25,1.25]) scatola(0.12,0.64,0.6,'parapetto',x,0.63,-PZ-1.7);
  for(const x of [-1.0,0,1.0]){
    ufficiale(x,-PZ-2.03,true);
    scatola(.43,.28,.055,'scuro',x,1.19,-PZ-1.65);
    piano(.47,.28,'acciaio',x,1.09,-PZ-1.50);
    piano(.24,.31,'teli',x+.30,1.088,-PZ-1.43);
  }
  for(const s of [-1,1]){
    // Targa luminosa della lunghezza di gara, arretrata rispetto alle corde.
    scatola(.55,.75,.08,'scuro',s*(PX+.84),.70,-7.85);
    pezzo(new THREE.PlaneGeometry(.46,.44),'schermo',s*(PX+.79),.84,-7.85,0,-s*Math.PI/2);
    if(!pubblicoPacchetto)ufficiale(s*5.6,-PZ-1.05);
    // Proiettori sulle spalle delle tribune, con pannelli chiari nell'atlante:
    // silhouette sportiva senza aggiungere luci o passaggi di render.
    const inizioProiettore=pezzi.length;
    scatola(.12,5.9,.12,'acciaio',s*21.8,3.25,fronte-1.1);
    scatola(1.5,.67,.18,'scuro',s*21.8,6.28,fronte-1.1);
    for(const dx of [-.5,0,.5]) pezzo(new THREE.PlaneGeometry(.40,.48),'cimasa',s*21.8+dx,6.28,fronte-.99,.25);
    for(const g of pezzi.slice(inizioProiettore)) g.userData.proiettore=true;
  }
  // Ingresso gara, fascia antiscivolo e targhe di profondità scandiscono il
  // ponte lungo la camera, mantenendo libero il corridoio a bordo vasca.
  for(const s of [-1,1]){
    piano(4.6,.10,'tappeto',s*9.6,.315,PZ+1.2);
    piano(.12,2.0,'giallo',s*(PX+1.0),.315,PZ+1.9);
  }
  const m=new THREE.MeshPhongMaterial({map:tex,vertexColors:true,aoMap:ombreSulBordo(proiettanoOmbra,pedate,sedili,mezzoX,mezzoZ),
    side:THREE.DoubleSide,alphaTest:0.35,shininess:18,specular:0x263c46});
  // La fascia bagnata occupa la pietra vicina all'acqua. Posizione e riflesso
  // dipendono dalla vasca e dalla camera, a parità di letture dell'atlante.
  m.onBeforeCompile=sh=>{
    sh.uniforms.uVascaArena={value:new THREE.Vector2(PX,PZ)};
    sh.uniforms.uMappaArena={value:new THREE.Vector2(2*mezzoX,2*mezzoZ)};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n attribute vec4 aRettangolo; varying vec4 vRettangolo;\n attribute vec2 aFinitura; varying vec2 vFinitura;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vRettangolo=aRettangolo; vFinitura=aFinitura;
        // I cartelloni corti alle testate sono larghi metà del lato lungo.
        if(aRettangolo.z>0.9 && abs(normal.x)>0.9) vMapUv.x*=0.5;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vRettangolo; varying vec2 vFinitura;
      uniform vec2 uVascaArena; uniform vec2 uMappaArena;`)
      .replace('#include <map_fragment>',`
        // Gradiente prima di fract: ai bordi delle scocche, i mipmap leggono
        // la scala della fila anziché il salto fra fine e inizio tessera.
        vec4 sampledDiffuseColor=textureGrad(map,vRettangolo.xy+fract(vMapUv)*vRettangolo.zw,
          dFdx(vMapUv)*vRettangolo.zw,dFdy(vMapUv)*vRettangolo.zw);
        diffuseColor*=sampledDiffuseColor;
        float bagnato=0.0;
        // Prima tessera dell'atlante, riservata alla pietra calpestabile.
        if(vRettangolo.x<0.01 && vRettangolo.y>0.7){
          vec2 pos=(vAoMapUv-0.5)*uMappaArena;
          vec2 distanza=abs(pos)-uVascaArena;
          float bordo=max(distanza.x,distanza.y);
          float lungo=distanza.x>distanza.y?pos.y:pos.x;
          // L’umido si spezza dove il pavimento asciuga, con una transizione
          // larga rispetto alle fughe. Sulle piastrelle asciutte il riflesso si perde.
          float fascia=1.48+0.44*sin(0.69*lungo)+0.20*sin(2.84*lungo+0.93*bordo);
          bagnato=1.0-smoothstep(fascia-0.63,fascia+0.64,bordo);
          bagnato*=0.83+0.17*cos(3.7*bordo-0.91*lungo);
          diffuseColor.rgb*=mix(vec3(1.0),vec3(0.65,0.73,0.75),bagnato);
        }`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        #ifdef USE_AOMAP
          reflectedLight.directDiffuse *= mix(vec3(0.84,0.93,1.0)*ambientOcclusion,vec3(1.0),ambientOcclusion*ambientOcclusion);
          reflectedLight.directSpecular *= ambientOcclusion;
        #endif`)
      // Three inizializza il materiale qui, prima di sommare le luci: cambia
      // solo il riflesso locale, lasciando colore e trasparenza dell'atlante.
      .replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
        material.specularShininess=vFinitura.x; material.specularColor*=vFinitura.y;
        material.specularShininess+=bagnato*48.0;material.specularColor*=1.0+2.7*bagnato;`)
      .replace('#include <opaque_fragment>',`
        if(bagnato>0.0){
          float radente=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
          outgoingLight=mix(outgoingLight,vec3(0.47,0.63,0.70),bagnato*radente*radente*0.25);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'arena-atlante-pietra-umida';
  m.forceSinglePass=true;
  // v1.47: i seggiolini prendono i colori dell'impianto (tre tinte per settore, come le poltrone di sempre) e i cartelloni la sua
  // tavolozza. Si ricolorano solo i vertici delle scocche e la striscia dei cartelloni: stessa mesh, nessuna chiamata in più.
  const scocche=[], sedieEFariTribuna=[]; let inizio=0;
  for(const g of pezzi){
    const n=g.attributes.position.count;
    if(g.userData.scocca) scocche.push({inizio,n,...g.userData.scocca});
    if((g.userData.scocca&&inizio>=verticiBordo&&inizio<inizioPensilina)||g.userData.proiettore) sedieEFariTribuna.push({inizio,n});
    inizio+=n;
  }
  const arena=new THREE.Mesh(unisci(pezzi),m); arena.name='Arena — gradoni, pubblico, bordo e ufficiali'; scene.add(arena);
  arena.userData.primoVerticeTribune=verticiBordo;
  const configurazioni=new Map();
  arena.userData.mostraStruttura=(coperturaPropria,inMare,disposizione='normale')=>{
    const g=arena.geometry;
    // Un indice alternativo riusa tutti gli attributi, mantenendo la geometria
    // originale non indicizzata per il mare e le altre cinque tipologie.
    if(coperturaPropria&&!configurazioni.has(disposizione)){
      const indici=[];
      // Al Foro le scocche sul lato lungo lasciano posto ai gradoni in
      // travertino; le sedie indipendenti in panchina restano disponibili.
      const esclusiPietra=new Set();
      if(disposizione==='foro-italico'||disposizione==='due-lati') for(const {inizio,n} of sedieEFariTribuna){
        for(let i=inizio;i<inizio+n;i++) esclusiPietra.add(i);
      }
      for(let i=0;i<g.attributes.position.count;i++){
        if(i>=inizioPensilina&&i<finePensilina) continue;
        if(disposizione!=='normale'&&i>=inizioTestate&&i<fineTestate) continue;
        if(disposizione==='due-lati'&&i>=verticiBordo&&i<fineTribunaNord) continue;
        if(esclusiPietra.has(i)) continue;
        indici.push(i);
      }
      configurazioni.set(disposizione,new THREE.Uint16BufferAttribute(indici,1));
    }
    g.setIndex(coperturaPropria?configurazioni.get(disposizione):null);
    // In mare si conservano soltanto le tribune basse di testata sui pontili.
    g.setDrawRange(inMare?fineTribunaNord-(finePensilina-inizioPensilina):0,Infinity);
  };
  arena.userData.tingiSedute=tinte=>{
    const colori=tinte.map(c=>new THREE.Color(c)), attributo=arena.geometry.attributes.color, a=attributo.array;
    for(const {inizio,n,settore,ombra} of scocche){
      const c=colori[settore];
      for(let i=0;i<n;i++){ const j=(inizio+i)*3; a[j]=ombra[i*3]*c.r; a[j+1]=ombra[i*3+1]*c.g; a[j+2]=ombra[i*3+2]*c.b; }
    }
    attributo.needsUpdate=true;
  };
  arena.userData.dipingiCartelloni=tavolozza=>{
    const x=tex.image.getContext('2d'); dipingiCartelloni(x,tavolozza); tex.needsUpdate=true;
  };
  return arena;
}

let telaioPorta, retePorta, materialeTelaio, materialeRete;
function preparaPorta(){
  const pezzi=[];
  const aggiungi=(g,x,y,z,rx=0,ry=0,rz=0,c=0xffffff)=>pezzi.push(colora(trasforma(g,x,y,z,rx,ry,rz),c));
  const tubo=(a,b,r=0.025,c=0xf1f5f1)=>{
    // Le testate entrano nei giunti: si spendono triangoli sui sostegni visibili.
    const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b), d=q.clone().sub(p), g=new THREE.CylinderGeometry(r,r,d.length(),6,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y,d.normalize()));
    const centro=p.add(q).multiplyScalar(0.5); aggiungi(g,centro.x,centro.y,centro.z,0,0,0,c);
  };
  function galleggiante(z){
    // Pontone lungo, con estremità smussate: 20 triangoli contro gli 80 della
    // capsula. Le fasce sopra il pelo e i giunti grigi ne spiegano la costruzione.
    const profilo=[[-.08,-.045],[.0,.065],[.91,.065],[.99,-.045],[.91,-.12],[0,-.12]], pos=[], uv=[];
    function tri(a,b,c){for(const p of [a,c,b]){pos.push(...p);uv.push(0,0);}}
    for(let i=0;i<6;i++){
      const a=profilo[i],b=profilo[(i+1)%6];
      tri([a[0],a[1],-.105],[b[0],b[1],-.105],[b[0],b[1],.105]);
      tri([a[0],a[1],-.105],[b[0],b[1],.105],[a[0],a[1],.105]);
    }
    for(const s of [-1,1]) for(let i=1;i<5;i++){
      const p=[profilo[0],profilo[i],profilo[i+1]].map(([x,y])=>[x,y,s*.105]);
      if(s<0)p.reverse();tri(...p);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    aggiungi(g,0,-.015,z,0,0,0,0xf4f2df);
    for(const x of [.15,.72]){
      aggiungi(new THREE.PlaneGeometry(.055,.215),x,.053,z,-Math.PI/2,0,0,0x8babb2);
      for(const s of [-1,1]) aggiungi(new THREE.PlaneGeometry(.055,.105),x,.0,z+s*.108,0,0,0,0x76949f);
    }
    aggiungi(new THREE.BoxGeometry(.11,.025,.16),.90,.064,z,0,0,0,0xf4d32d);
  }
  for(const z of [-GW-0.04,GW+0.04]){
    aggiungi(new THREE.BoxGeometry(0.08,GH+0.3,0.08),0,(GH+0.3)/2-0.3,z);
    galleggiante(z);
    tubo([0.07,GH+0.015,z],[0.8,GH-0.015,z]);
    tubo([0.8,GH-0.015,z],[0.86,0.04,z]);
    tubo([.1,.08,z],[.79,GH-.015,z],.013,0x9fb9bf);
    aggiungi(new THREE.BoxGeometry(.13,.07,.15),.81,.095,z,0,0,0,0x718f9b);
    // Legature della rete, appena sotto la traversa e sui sostegni.
    for(const x of [0.04,0.77]) aggiungi(new THREE.BoxGeometry(0.04,0.065,0.105),x,GH-0.01,z,0,0,0,0xe1e8e7);
  }
  aggiungi(new THREE.BoxGeometry(0.08,0.08,GW*2+0.16),0,GH+0.04,0);
  tubo([0.8,0.04,-GW-0.04],[0.8,0.04,GW+0.04]);
  tubo([0.8,GH-0.015,-GW-0.04],[0.8,GH-0.015,GW+0.04]);
  telaioPorta=unisci(pezzi);
  materialeTelaio=sottAcqua(new THREE.MeshPhongMaterial({color:0xffffff,vertexColors:true,shininess:65}));
  const texture=tela(256,256,x=>{
    // Fra due nodi il cordino flette di pochi millimetri, con la costa in luce.
    function brins(decalage,largeur,couleur){
      x.strokeStyle=couleur; x.lineWidth=largeur; x.lineCap='round'; x.beginPath();
      for(let i=0;i<=256;i+=64)for(let j=0;j<256;j+=64){
        const d=decalage;
        x.moveTo(j+d,i+d); x.quadraticCurveTo(j+32+d,i+5+d,j+64+d,i+d);
        x.moveTo(i+d,j+d); x.quadraticCurveTo(i+2+d,j+32+d,i+d,j+64+d);
      }
      x.stroke();
    }
    brins(1.6,6,'rgba(61,89,95,.78)'); brins(0,4.2,'#e5e9d8');
    x.fillStyle='#f9fae9';
    for(let i=0;i<=256;i+=64)for(let j=0;j<=256;j+=64){x.beginPath();x.ellipse(i,j,3.8,2.7,.45,0,Math.PI*2);x.fill();}
  });
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  const pannelli=[];
  function pannello(w,h,x,y,z,rx,ry,colonne,righe,curvatura){
    const piano=new THREE.PlaneGeometry(w,h,colonne,righe);
    const p=piano.attributes.position,uv=piano.attributes.uv;
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      // Spanciatura solo all'interno. I quattro bordi di ogni telo restano legati al telaio.
      p.setZ(i,curvatura*Math.sin(u*Math.PI)*Math.sin(v*Math.PI));
      uv.setXY(i,u*w/.48,v*h/.48);
    }
    piano.computeVertexNormals();
    pannelli.push(trasforma(piano,x,y,z,rx,ry));
  }
  const H=GH+.34,larghezza=GW*2+.16;
  pannello(larghezza,H,.8,H/2-.3,0,0,Math.PI/2,4,2,.14);
  pannello(.8,larghezza,.4,GH+.04,0,-Math.PI/2,0,2,4,-.055);
  for(const z of [-GW-.08,GW+.08]) pannello(.8,H,.4,H/2-.3,z,0,0,1,1,0);
  retePorta=unisci(pannelli);
  // Il filtro dei mipmap media fili e vuoti: con una soglia quasi zero la rete
  // lontana diventava un pannello pieno. La copertura conserva i fili vicini.
  materialeRete=sottAcqua(new THREE.MeshLambertMaterial({map:texture,color:0xeaf4ec,side:THREE.DoubleSide,alphaTest:0.35,alphaToCoverage:true}));
  materialeRete.forceSinglePass=true;
}

export function creaPorta(scene,sign){
  if(!telaioPorta) preparaPorta();
  const g=new THREE.Group(); g.name='Porta 3 × 0,90 m';
  const frame=new THREE.Mesh(telaioPorta,materialeTelaio), net=new THREE.Mesh(retePorta,materialeRete);
  frame.name='Telaio 80 mm e galleggianti'; net.name='Rete profonda 0,80 m'; g.add(frame,net);
  g.position.x=sign*HL; g.rotation.y=sign>0?0:Math.PI; scene.add(g); return g;
}

// Rulli esagonali con testate ritagliate e cavo continuo: 18 triangoli per
// galleggiante. La sagoma resta a sei lati, anche nei replay dal pelo dell'acqua.
export function creaCorde(scene,semiVascaX,semiVascaZ){
  const side=new THREE.CylinderGeometry(0.085,0.085,0.18,6,1,true); side.rotateZ(-Math.PI/2);
  const parete=side.toNonIndexed();side.dispose();
  for(let i=0;i<parete.attributes.uv.count;i++) parete.attributes.uv.setY(i,.5+parete.attributes.uv.getY(i)*.5);
  const parti=[parete];
  for(const s of [-1,1]){
    const g=trasforma(new THREE.PlaneGeometry(.17,.17),s*.09,0,0,0,s*Math.PI/2);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*.5);
    parti.push(g);
  }
  const cavo=trasforma(new THREE.PlaneGeometry(0.31,0.022),0,0,0,-Math.PI/2);
  for(let i=0;i<cavo.attributes.uv.count;i++) cavo.attributes.uv.setY(i,2); parti.push(cavo);
  const g=unisci(parti), punti=[];
  const bianco=0xf4f7ed, rosso=0xe73440, laterale=HW+.2, retroPozzetto=HL+LARGHEZZA_POZZETTO;
  // I tratti condividono gli estremi: nei nodi si incrociano i cavi, con
  // i rulli ai due lati. Le due altezze evitano superfici sovrapposte al nodo.
  function tratto(x0,z0,x1,z1,colore){
    const dx=x1-x0, dz=z1-z0, lunghezza=Math.hypot(dx,dz);
    const numero=Math.max(1,Math.round(lunghezza/.37));
    const angolo=-Math.atan2(dz,dx), passo=lunghezza/numero;
    for(let i=0;i<numero;i++){
      const u=(i+.5)/numero, x=x0+dx*u, z=z0+dz*u;
      punti.push([x,z,angolo,typeof colore==='function'?colore(x):colore,passo/.31,dx===0?.046:.04]);
    }
  }
  function zonaLaterale(x,lato){
    const metri=HL-Math.abs(x);
    if(metri<0)return lato<0&&-metri<LARGHEZZA_POZZETTO?rosso:bianco;
    return metri<2?rosso:metri<6?0xffd733:0x2ebf7b;
  }
  for(const lato of [-1,1]){
    const z=lato*laterale;
    const nodi=lato<0
      ? [-semiVascaX,-retroPozzetto,-HL,HL,retroPozzetto,semiVascaX]
      : [-semiVascaX,-HL,HL,semiVascaX];
    for(let i=1;i<nodi.length;i++)tratto(nodi[i-1],z,nodi[i],z,x=>zonaLaterale(x,lato));
  }
  for(const fondo of [-1,1]){
    const x=fondo*HL;
    for(const lato of [-1,1]){
      const z=lato*laterale;
      tratto(x,lato*GW,x,z,bianco);
      tratto(x,z,x,lato*semiVascaZ,lato<0?rosso:bianco);
    }
    // Sul lato panchine il pozzetto è compreso fra la linea di fondo e il
    // ritorno rosso alle sue spalle. La parete laterale chiude il quarto lato.
    const ritorno=fondo*retroPozzetto;
    tratto(ritorno,-laterale,ritorno,-semiVascaZ,rosso);
  }
  const map=tela(64,128,x=>{
    x.fillStyle='#f3f5ef';x.fillRect(0,0,64,64);
    // Anelli del rullo: gole scure e labbro chiaro, distinguibili dal cavo.
    for(let y=3;y<64;y+=10){x.fillStyle='#98aaa9';x.fillRect(0,y,64,2);x.fillStyle='#fff';x.fillRect(0,y+2,64,2);}
    x.beginPath();
    for(let i=0;i<6;i++){const a=i*Math.PI/3,px=32+Math.cos(a)*31,py=96+Math.sin(a)*31;if(i)x.lineTo(px,py);else x.moveTo(px,py);}
    x.closePath();x.fillStyle='#b2bfba';x.fill();
    x.strokeStyle='#faffed';x.lineWidth=3;x.beginPath();x.arc(32,96,23,0,Math.PI*2);x.stroke();
    x.fillStyle='#eaf0e6';x.beginPath();x.arc(32,96,18,0,Math.PI*2);x.fill();
    x.fillStyle='#4d625f';x.beginPath();x.arc(32,96,5,0,Math.PI*2);x.fill();
  });
  const m=new THREE.MeshPhongMaterial({map,color:0xffffff,shininess:48,side:THREE.DoubleSide,alphaTest:.35});
  m.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.13,0.18,0.17),step(1.5,vMapUv.y));'); };
  sottAcqua(m,{chiave:'corde-rulli-cavo-v068'});
  m.forceSinglePass=true;
  const corde=new THREE.InstancedMesh(g,m,punti.length), matrix=new THREE.Matrix4(), q=new THREE.Quaternion();
  punti.forEach(([x,z,a,c,scala,y],i)=>{
    matrix.compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(Y,a),new THREE.Vector3(scala,1,1));
    corde.setMatrixAt(i,matrix); corde.setColorAt(i,new THREE.Color(c));
  });
  corde.name='Corde con rulli e cavo'; scene.add(corde); return corde;
}
