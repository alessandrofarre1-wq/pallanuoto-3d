// Gli impianti diversi dal mare (v1.47, Ale 20/12: «creare diverse piscine così cambiano location»): palazzetto di città, grande
// arena, piscina storica con la volta e stadio del nuoto all'aperto. Vasca, bordo, tribuna e panchine restano quelli del gioco;
// cambia quello che c'è intorno, al posto dei dintorni del mare. Ogni impianto è un solo oggetto con lo stesso materiale dei
// dintorni (dintorni.js, creaDintorniDa): parti illuminate ripetute dall'atlante vicino (pareti, pavimenti, travi), parti dipinte
// senza luci dall'atlante lontano (pubblico, finestre, lampade, schermi) e, all'aperto, il cielo. Meno triangoli dei dintorni del
// mare (circa 1.000) e una sola chiamata: i limiti del telefono non cambiano. Disegni con un hash fisso, mai rndGrafica.
// Nessun nome di città o di piscina vera (regola v1.14), solo «WATERPOLO 7» e «FAIR PLAY» come sui cartelloni.
import * as THREE from 'three';
import { parte, preparaPezzi, triangoloCielo, TIPI_DINTORNI as T, dipingiCielo, tela, pennello, hashDintorni as h, creaDintorniDa } from './dintorni.js';

const L=2048, A=1024, CELLA=128;
const CENTRO=new THREE.Vector3(0,8,0);
// Bordo della vasca coperto dall'arena (dintorni.js usa lo stesso rettangolo): il pavimento della sala parte da qui.
const bordo=(PX,PZ)=>[PX+7.3,PZ+7.3];

// ---------- geometria ----------
// Quadrilatero da quattro punti visti da dentro (in basso a sinistra, in basso a destra, in alto a destra, in alto a sinistra), uv
// 0..1. Se l'ordine guarda fuori lo si specchia: la faccia e la normale restano verso il centro e le scritte si leggono da dentro.
function quad(a,b,c,d){
  let P=[a,b,c,d].map(p=>new THREE.Vector3(...p));
  const n=new THREE.Vector3().subVectors(P[1],P[0]).cross(new THREE.Vector3().subVectors(P[3],P[0]));
  const medio=P.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(0.25);
  if(n.dot(new THREE.Vector3().subVectors(CENTRO,medio))<0) P=[P[1],P[0],P[3],P[2]];
  const uv=[[0,0],[1,0],[1,1],[0,1]], ordine=[0,1,2,0,2,3];
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(ordine.flatMap(i=>P[i].toArray()),3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(ordine.flatMap(i=>uv[i]),2));
  g.computeVertexNormals();
  return g;
}
// Lo stesso quadrilatero in n strisce lungo u: sui gradoni a trapezio le file restano dritte.
function strisce(a,b,c,d,n){
  const lerp=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t), pezzi=[];
  for(let i=0;i<n;i++){
    const t0=i/n, t1=(i+1)/n, g=quad(lerp(a,b,t0),lerp(a,b,t1),lerp(d,c,t1),lerp(d,c,t0));
    const uv=g.attributes.uv;
    for(let k=0;k<uv.count;k++) uv.setX(k,t0+(t1-t0)*uv.getX(k));
    pezzi.push(g);
  }
  return pezzi;
}
// Porta le uv 0..1 nella zona [x, y, larghezza, altezza] dell'atlante lontano (pixel, dall'alto).
function inZona(g,[x,y,w,hz]){
  const uv=g.attributes.uv;
  for(let k=0;k<uv.count;k++) uv.setXY(k,(x+uv.getX(k)*w)/L,1-(y+(1-uv.getY(k))*hz)/A);
  return g;
}
// Rettangoli concentrici: quattro trapezi (o strisce) fra un anello interno e uno esterno. Ogni lato è [sx, dx] visto da dentro.
function anello([xi,zi0,zi1],yi,[xe,ze0,ze1],ye){
  return [
    [[-xi,yi,zi0],[xi,yi,zi0],[xe,ye,ze0],[-xe,ye,ze0]],   // nord (lato della tribuna)
    [[xi,yi,zi1],[-xi,yi,zi1],[-xe,ye,ze1],[xe,ye,ze1]],   // sud (lato della telecamera)
    [[-xi,yi,zi1],[-xi,yi,zi0],[-xe,ye,ze0],[-xe,ye,ze1]], // ovest
    [[xi,yi,zi0],[xi,yi,zi1],[xe,ye,ze1],[xe,ye,ze0]],     // est
  ];
}
// Ogni triangolo con la faccia verso un punto (o, con «fuori», dalla parte opposta): il materiale degli impianti scarta il retro
// (dintorni.js, SALA), quindi da dentro si vede tutto e da fuori pareti e soffitto si aprono. Solo geometrie senza indice.
function orienta(g,verso=CENTRO,fuori=false){
  if(g.index) return g;
  const P=g.attributes.position, U=g.attributes.uv, a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  const scambia=(attr,i,j)=>{ for(let k=0;k<attr.itemSize;k++){ const t=attr.array[i*attr.itemSize+k]; attr.array[i*attr.itemSize+k]=attr.array[j*attr.itemSize+k]; attr.array[j*attr.itemSize+k]=t; } };
  for(let i=0;i<P.count;i+=3){
    a.fromBufferAttribute(P,i); b.fromBufferAttribute(P,i+1); c.fromBufferAttribute(P,i+2);
    const medio=a.clone().add(b).add(c).multiplyScalar(1/3), n=b.clone().sub(a).cross(c.clone().sub(a));
    const d=n.dot(verso.clone().sub(medio))*(fuori?-1:1);
    if(d<0){ scambia(P,i+1,i+2); if(U) scambia(U,i+1,i+2); }
  }
  g.computeVertexNormals();
  return g;
}
function costruttore(celle){
  const {pezzi,pezzo}=preparaPezzi(celle), dipinti=[];
  function arredo(costruisci,vicino,dipinto){
    const elemento=costruttore(celle);
    costruisci(elemento);
    for(const g of elemento.parti()){
      const tipi=g.getAttribute('aTipo');
      tipi.array.fill(tipi.getX(0)===T.vicino?vicino:dipinto);
      dipinti.push(g);
    }
  }
  return {
    // parte illuminata, ripetuta nella cella dell'atlante vicino ogni «passo» metri (le scatole chiuse restano con le facce fuori)
    muro(g,cella,colore,passoU=2,passoV=passoU,larg=1,alt=1){ return pezzo(orienta(g),cella,colore,{su:larg/passoU,sv:alt/passoV}); },
    dipinto(g,zona,colore=0xffffff,fuoriDa=null){ dipinti.push(parte(inZona(fuoriDa?orienta(g,fuoriDa,true):orienta(g),zona),T.lontano,colore)); return g; },
    torreInTestata(costruisci){ arredo(costruisci,T.torreVicina,T.torreDipinta); },
    condottoLaterale(costruisci){ arredo(costruisci,T.condottoVicino,T.condottoDipinto); },
    cielo(){ dipinti.push(parte(triangoloCielo(),T.cielo)); },
    parti(){ return [...pezzi.map(g=>parte(g,T.vicino)),...dipinti]; },
  };
}
const lato=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
// Pavimento fra il bordo dell'arena e le pareti: quattro fasce alla quota del bordo.
function pavimento(c,PX,PZ,[x0,z0,z1],cella,colore,passo){
  const [bx,bz]=bordo(PX,PZ), y=0.295;
  const fasce=[[[-x0,y,z0],[x0,y,z0],[x0,y,-bz],[-x0,y,-bz]],[[-x0,y,bz],[x0,y,bz],[x0,y,z1],[-x0,y,z1]],
    [[-x0,y,-bz],[-bx,y,-bz],[-bx,y,bz],[-x0,y,bz]],[[bx,y,-bz],[x0,y,-bz],[x0,y,bz],[bx,y,bz]]];
  for(const f of fasce) c.muro(quad(...f),cella,colore,passo,passo,lato(f[0],f[1]),lato(f[1],f[2]));
}
function scatola(c,w,hh,d,x,y,z,cella,colore,passo=1){
  const g=new THREE.BoxGeometry(w,hh,d); g.translate(x,y,z);
  return c.muro(g,cella,colore,passo,passo,Math.max(w,d),hh);
}

// ---------- pittura ----------
const mix=(a,b,k)=>{ const A2=new THREE.Color(a), B=new THREE.Color(b); return '#'+A2.lerp(B,k).getHexString(); };
function atlanteVicino(celle,dipingi){
  const c=tela(512,512), x=pennello(c);
  x.fillStyle='#ffffff'; x.fillRect(0,0,512,512);
  for(const [nome,[i,j]] of Object.entries(celle)){
    x.save(); x.translate(i*CELLA,j*CELLA); x.beginPath(); x.rect(0,0,CELLA,CELLA); x.clip(); dipingi[nome](x,CELLA); x.restore();
  }
  return c;
}
function grana(x,w,hh,seme,chiaro,scuro,n=420){
  for(let i=0;i<n;i++){ x.fillStyle=i%2?chiaro:scuro; x.fillRect(Math.floor(h(seme+i)*w),Math.floor(h(seme+i*7+3)*hh),1+(i%5===0),1); }
}
const piastrelle=(fondo,fuga,lato2,seme,varia=0.06)=>(x,w)=>{
  x.fillStyle=fuga; x.fillRect(0,0,w,w);
  for(let r=0;r<w/lato2;r++) for(let q=0;q<w/lato2;q++){
    x.fillStyle=mix(fondo,h(seme+r*17+q*131)>0.5?'#ffffff':'#000000',h(seme+r*7+q*29)*varia);
    x.fillRect(q*lato2+1,r*lato2+1,lato2-2,lato2-2);
  }
};
const intonaco=(fondo,seme,giunti=null)=>(x,w)=>{
  x.fillStyle=fondo; x.fillRect(0,0,w,w); grana(x,w,w,seme,'rgba(255,255,255,.18)','rgba(0,0,0,.10)');
  if(giunti){ x.fillStyle=giunti; x.fillRect(0,w-2,w,2); x.fillRect(w-2,0,2,w); }
};
const lamiera=(chiaro,scuro)=>(x,w)=>{
  for(let i=0;i<w;i+=8){ const g=x.createLinearGradient(i,0,i+8,0); g.addColorStop(0,scuro); g.addColorStop(0.5,chiaro); g.addColorStop(1,scuro); x.fillStyle=g; x.fillRect(i,0,8,w); }
};
const traliccio=(fondo,luce,ombra)=>(x,w)=>{
  x.fillStyle=fondo; x.fillRect(0,0,w,w); x.strokeStyle=luce; x.lineWidth=7;
  x.beginPath(); for(let i=-w;i<w*2;i+=w/2){ x.moveTo(i,0); x.lineTo(i+w/2,w); x.moveTo(i+w/2,0); x.lineTo(i,w); } x.stroke();
  x.fillStyle=luce; x.fillRect(0,0,w,12); x.fillRect(0,w-12,w,12); x.fillStyle=ombra; x.fillRect(0,12,w,3); x.fillRect(0,w-15,w,3);
};
const tinta=colore=>(x,w)=>{ x.fillStyle=colore; x.fillRect(0,0,w,w); };

// Pubblico dipinto per i gradoni lontani: file di sedili dal basso (vicino all'acqua) verso l'alto, persone con maglie diverse e
// qualche posto vuoto. «velo» scurisce le file sotto il tetto o nella penombra dell'arena.
function folla(x,[rx,ry,rw,rh],{righe,sedile,seme,densita=0.8,maglie,velo=null,veloAlto=null}){
  const pelli=['#e7b893','#c98f68','#f2cfaf','#8f5d43','#d9a57d'];
  for(let r=0;r<righe;r++){
    const hr=rh/righe, y0=ry+rh-(r+1)*hr;
    x.fillStyle=mix(sedile,'#000000',0.18); x.fillRect(rx,y0,rw,hr);
    x.fillStyle=sedile; x.fillRect(rx,y0+hr*0.30,rw,hr*0.46);
    x.fillStyle='rgba(0,0,0,.30)'; x.fillRect(rx,y0+hr*0.80,rw,hr*0.20);
    const passo=Math.max(4,hr*0.66);
    for(let px=rx+(r%2)*passo*0.5+passo*0.5;px<rx+rw-1;px+=passo){
      const k=h(seme+r*9973+Math.round(px)*31);
      if(k>densita) continue;
      x.fillStyle=maglie[Math.floor(h(seme+Math.round(px)*7+r*13)*maglie.length)];
      x.fillRect(px-passo*0.32,y0+hr*0.30,passo*0.64,hr*0.52);
      x.fillStyle=pelli[Math.floor(h(seme+Math.round(px)+r*101)*pelli.length)];
      x.beginPath(); x.ellipse(px,y0+hr*0.22,passo*0.21,hr*0.17,0,0,Math.PI*2); x.fill();
      if(k<0.05){ x.fillRect(px+passo*0.18,y0-hr*0.25,passo*0.12,hr*0.5); }   // un braccio alzato ogni tanto
    }
  }
  if(velo){ x.fillStyle=velo; x.fillRect(rx,ry,rw,rh); }
  if(veloAlto){ const g=x.createLinearGradient(0,ry,0,ry+rh); g.addColorStop(0,veloAlto); g.addColorStop(0.7,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(rx,ry,rw,rh); }
}
// Nastro di cartelloni o di led: campate alternate con i due testi del gioco e qualche onda.
function nastroPubblicita(x,[rx,ry,rw,rh],colori,testo,campate=12,luminoso=false){
  const w=rw/campate;
  for(let i=0;i<campate;i++){
    const a=rx+i*w, [fondo,scritta]=colori[i%colori.length];
    const g=x.createLinearGradient(a,ry,a,ry+rh); g.addColorStop(0,mix(fondo,'#ffffff',luminoso?0.22:0.08)); g.addColorStop(1,mix(fondo,'#000000',0.18));
    x.fillStyle=g; x.fillRect(a,ry,w,rh);
    x.strokeStyle=mix(fondo,'#ffffff',0.35); x.lineWidth=Math.max(2,rh*0.06);
    x.beginPath(); x.moveTo(a+w*0.62,ry+rh); x.bezierCurveTo(a+w*0.75,ry+rh*0.8,a+w*0.8,ry+rh*0.1,a+w,ry+rh*0.2); x.stroke();
    x.fillStyle=scritta; x.font=`${i%2?'600':'italic bold'} ${Math.round(rh*0.52)}px sans-serif`; x.textAlign='left'; x.textBaseline='middle';
    x.fillText(i%2?'FAIR PLAY':testo,a+w*0.07,ry+rh*0.52,w*0.62);
    x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(a+w-2,ry,2,rh);
  }
}
function finestre(x,[rx,ry,rw,rh],n,{telaio,vetro,cielo,arco=false,montanti=3}){
  if(!arco){ x.fillStyle=telaio; x.fillRect(rx,ry,rw,rh); }
  const w=rw/n;
  for(let i=0;i<n;i++){
    const a=rx+i*w+w*0.08, b=ry+rh*0.08, fw=w*0.84, fh=rh*0.84;
    const forma=()=>{ x.beginPath(); if(arco){ x.moveTo(a,b+fh); x.lineTo(a,b+fw/2); x.arc(a+fw/2,b+fw/2,fw/2,Math.PI,0); x.lineTo(a+fw,b+fh); x.closePath(); } else x.rect(a,b,fw,fh); };
    if(arco){ x.fillStyle=telaio; forma(); x.lineWidth=fw*0.10; x.strokeStyle=telaio; x.stroke(); }
    const g=x.createLinearGradient(0,b,0,b+fh); g.addColorStop(0,cielo); g.addColorStop(0.55,vetro); g.addColorStop(1,mix(vetro,'#ffffff',0.35));
    x.fillStyle=g; forma(); x.fill();
    x.save(); forma(); x.clip(); x.strokeStyle=telaio; x.lineWidth=Math.max(2,fw*0.045);
    x.beginPath(); for(let m=1;m<=montanti;m++){ const u=a+fw*m/(montanti+1); x.moveTo(u,b); x.lineTo(u,b+fh); }
    for(let m=1;m<4;m++){ const v=b+fh*m/4; x.moveTo(a,v); x.lineTo(a+fw,v); } x.stroke();
    x.fillStyle='rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(a,b+fh*0.9); x.lineTo(a+fw*0.35,b); x.lineTo(a+fw*0.5,b); x.lineTo(a+fw*0.15,b+fh); x.fill();
    x.restore();
  }
}
function faro(x,cx,cy,r,colore='#fffdf2'){
  x.fillStyle='#2b2f38'; x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.fill();
  const g=x.createRadialGradient(cx,cy,0,cx,cy,r*0.86); g.addColorStop(0,'#ffffff'); g.addColorStop(0.55,colore); g.addColorStop(1,mix(colore,'#8a8f99',0.4));
  x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r*0.86,0,Math.PI*2); x.fill();
}
function schermo(x,[rx,ry,rw,rh],accento){
  x.fillStyle='#0b0f18'; x.fillRect(rx,ry,rw,rh);
  const g=x.createLinearGradient(rx,ry,rx,ry+rh); g.addColorStop(0,mix(accento,'#000000',0.35)); g.addColorStop(1,'#05070c');
  x.fillStyle=g; x.fillRect(rx+rw*0.03,ry+rh*0.06,rw*0.94,rh*0.88);
  x.fillStyle='#4fc3d9'; x.fillRect(rx+rw*0.1,ry+rh*0.66,rw*0.8,rh*0.16);
  x.fillStyle='#e9fbff'; x.font=`italic bold ${Math.round(rh*0.26)}px sans-serif`; x.textAlign='center'; x.textBaseline='middle';
  x.fillText('WATERPOLO 7',rx+rw/2,ry+rh*0.36,rw*0.86);
  x.fillStyle='#0b2130'; x.font=`bold ${Math.round(rh*0.12)}px sans-serif`; x.fillText('FAIR PLAY',rx+rw/2,ry+rh*0.74,rw*0.7);
}

// ---------- palazzetto: piscina coperta di città ----------
function palazzetto(PX,PZ){
  const CELLE={pavimento:[0,0],zoccolo:[1,0],parete:[2,0],tetto:[3,0],acciaio:[0,1],scuro:[1,1]};
  const vicino=atlanteVicino(CELLE,{
    pavimento:piastrelle('#c9d3d6','#9aa7ab',32,11), zoccolo:piastrelle('#2f8fa7','#1d6377',16,23,0.1),
    parete:intonaco('#e8dfc9',31,'#cfc4aa'), tetto:lamiera('#d7dcdf','#9ea8ae'), acciaio:traliccio('#1f5f9e','#2f7fcf','#123a63'), scuro:tinta('#3b4650'),
  });
  const lontano=tela(L,A), x=pennello(lontano);
  const FIN=[0,0,L,120], LAMP=[0,136,L,40], TAB=[0,192,512,224], STRISCIONE=[528,192,192,600];
  finestre(x,FIN,16,{telaio:'#8b969c',vetro:'#bfe2f2',cielo:'#e9f6fb'});
  x.fillStyle='#4b545b'; x.fillRect(...LAMP); for(let i=0;i<24;i++){ x.fillStyle='#fbfdff'; x.fillRect(LAMP[0]+i*L/24+10,LAMP[1]+12,L/24-20,16); }
  schermo(x,TAB,'#1f5f9e');
  for(let k=0;k<3;k++){ const [sx,sy,sw,sh]=STRISCIONE, a=sx+k*sw/3; x.fillStyle=['#c62f3c','#f4f1e8','#1f5f9e'][k]; x.fillRect(a,sy,sw/3,sh); }
  x.fillStyle='#fdf8ee'; x.font='bold 46px sans-serif'; x.textAlign='center'; x.save(); x.translate(624,492); x.rotate(-Math.PI/2); x.fillText('WATERPOLO 7',0,16); x.restore();
  const c=costruttore(CELLE), X=28, Z0=-28, Z1=28, H=12;
  pavimento(c,PX,PZ,[X,Z0,Z1],'pavimento','#ffffff',2);
  const pareti=[[[-X,0,Z0],[X,0,Z0]],[[X,0,Z1],[-X,0,Z1]],[[-X,0,Z1],[-X,0,Z0]],[[X,0,Z0],[X,0,Z1]]];
  for(const [a,b] of pareti){
    const fascia=(y0,y1)=>quad([a[0],y0,a[2]],[b[0],y0,b[2]],[b[0],y1,b[2]],[a[0],y1,a[2]]), L2=lato(a,b);
    c.muro(fascia(0.3,2.8),'zoccolo','#ffffff',1.5,1.5,L2,2.5);
    c.muro(fascia(2.8,8.6),'parete','#ffffff',3,3,L2,5.8);
    c.dipinto(fascia(8.6,11),FIN);
    c.muro(fascia(11,H),'parete','#f1ead8',3,3,L2,1);
  }
  c.muro(quad([-X,H,Z1],[X,H,Z1],[X,H,Z0],[-X,H,Z0]),'tetto','#ffffff',3,3,2*X,Z1-Z0);
  for(let i=-3;i<=3;i++) scatola(c,0.5,1.4,Z1-Z0,i*8,H-0.7,0,'acciaio','#ffffff',1.6);
  for(const z of [-13,-4.5,4.5,13]) c.dipinto(quad([-X+2,H-1.5,z+0.35],[X-2,H-1.5,z+0.35],[X-2,H-1.5,z-0.35],[-X+2,H-1.5,z-0.35]),LAMP);
  c.dipinto(quad([-5,8.7,Z0+0.1],[5,8.7,Z0+0.1],[5,11.1,Z0+0.1],[-5,11.1,Z0+0.1]),TAB);
  for(const s of [-1,1]) for(const z of [-14,0,14]) c.dipinto(quad([s*(X-0.1),3.4,z-0.9],[s*(X-0.1),3.4,z+0.9],[s*(X-0.1),8.4,z+0.9],[s*(X-0.1),8.4,z-0.9]),STRISCIONE);
  return {parti:c.parti(),lontano,vicino,tetto:H,nome:'Impianto — palazzetto: piastrelle, finestre alte, travi e lampade'};
}

// ---------- grande arena: coperta, gradinate tutto intorno, luci di scena ----------
function grandeArena(PX,PZ){
  const CELLE={pavimento:[0,0],parete:[1,0],tetto:[2,0],acciaio:[3,0],bordo:[0,1]};
  const vicino=atlanteVicino(CELLE,{
    pavimento:piastrelle('#3a4452','#262d37',32,41), parete:intonaco('#1b2233',43,'#121826'), tetto:(x,w)=>{ x.fillStyle='#0d1119'; x.fillRect(0,0,w,w); x.strokeStyle='#1d2535'; x.lineWidth=3; for(let i=0;i<=w;i+=32){ x.beginPath(); x.moveTo(i,0); x.lineTo(i,w); x.moveTo(0,i); x.lineTo(w,i); x.stroke(); } },
    acciaio:traliccio('#3c4352','#7c8596','#20242d'), bordo:tinta('#11151f'),
  });
  const lontano=tela(L,A), x=pennello(lontano);
  const BASSO=[0,0,L,300], ALTO=[0,308,L,300], LED=[0,616,L,56], LED2=[0,680,L,40], FARO=[0,728,96,96], CUBO=[104,728,512,256];
  const maglie=['#c8283a','#f2f2f2','#1d4fa0','#f4c430','#2a2a2a','#e8e8e8','#b32335'];
  folla(x,BASSO,{righe:16,sedile:'#7a1826',seme:501,densita:0.86,maglie,velo:'rgba(6,8,18,.30)'});
  folla(x,ALTO,{righe:16,sedile:'#6a1520',seme:907,densita:0.78,maglie,velo:'rgba(6,8,18,.48)',veloAlto:'rgba(4,5,12,.55)'});
  nastroPubblicita(x,LED,[['#0b1630','#5fe1ff'],['#2a0b3a','#ff7ad1'],['#0b2a22','#6dffb2']],'WATERPOLO 7',14,true);
  nastroPubblicita(x,LED2,[['#101a2e','#ffffff'],['#3a0e16','#ffd166']],'WATERPOLO 7',16,true);
  faro(x,FARO[0]+48,FARO[1]+48,46,'#fff7e0');
  schermo(x,CUBO,'#7a1826');
  const c=costruttore(CELLE);
  const I=[31,-30,31], M=[40,-38.5,39.5], E=[48,-46,47], TETTO=34;
  pavimento(c,PX,PZ,I,'pavimento','#ffffff',2);
  for(const f of anello(I,0.3,I,3.6)) c.muro(quad(...f),'parete','#ffffff',2,2,lato(f[0],f[1]),3.3);
  for(const f of anello([I[0]-0.05,I[1]+0.05,I[2]-0.05],2.3,[I[0]-0.05,I[1]+0.05,I[2]-0.05],3.4)) c.dipinto(quad(...f),LED);
  for(const f of anello(I,3.6,M,12.5)) for(const g of strisce(...f,6)) c.dipinto(g,BASSO);
  const Mf=[M[0]+0.8,M[1]-0.8,M[2]+0.8];
  for(const f of anello(M,12.5,M,13.6)) c.muro(quad(...f),'bordo','#ffffff',2,2,lato(f[0],f[1]),1.1);
  for(const f of anello([M[0]-0.04,M[1]+0.04,M[2]-0.04],12.7,[M[0]-0.04,M[1]+0.04,M[2]-0.04],13.5)) c.dipinto(quad(...f),LED2);
  for(const f of anello(M,13.6,Mf,13.6)) c.muro(quad(...f),'bordo','#ffffff',2,2,lato(f[0],f[1]),0.8);
  for(const f of anello(Mf,13.6,E,25)) for(const g of strisce(...f,6)) c.dipinto(g,ALTO);
  for(const f of anello(E,25,E,TETTO)) c.muro(quad(...f),'parete','#ffffff',4,4,lato(f[0],f[1]),TETTO-25);
  c.muro(quad([-E[0],TETTO,E[2]],[E[0],TETTO,E[2]],[E[0],TETTO,E[1]],[-E[0],TETTO,E[1]]),'tetto','#ffffff',4,4,2*E[0],E[2]-E[1]);
  // anello di fari sopra la vasca e maxischermo a quattro facce al centro
  const RX=20, RZ=16, YR=27;
  for(const s of [-1,1]){ scatola(c,2*RX,0.7,0.7,0,YR,s*RZ,'acciaio','#ffffff',1); scatola(c,0.7,0.7,2*RZ,s*RX,YR,0,'acciaio','#ffffff',1); }
  for(let i=0;i<6;i++) for(const s of [-1,1]){
    const fx=-RX+4+i*(2*RX-8)/5;
    c.dipinto(quad([fx-0.6,YR-0.4,s*RZ+0.6],[fx+0.6,YR-0.4,s*RZ+0.6],[fx+0.6,YR-0.4,s*RZ-0.6],[fx-0.6,YR-0.4,s*RZ-0.6]),FARO);
  }
  for(let i=0;i<3;i++) for(const s of [-1,1]){
    const fz=-RZ+5+i*(2*RZ-10)/2;
    c.dipinto(quad([s*RX-0.6,YR-0.4,fz+0.6],[s*RX+0.6,YR-0.4,fz+0.6],[s*RX+0.6,YR-0.4,fz-0.6],[s*RX-0.6,YR-0.4,fz-0.6]),FARO);
  }
  const C=3.5, YC=23.5, HC=2;
  scatola(c,2*C,0.5,2*C,0,YC-HC-0.25,0,'acciaio','#ffffff',1); scatola(c,0.4,TETTO-YC-HC,0.4,0,(TETTO+YC+HC)/2,0,'acciaio','#ffffff',1);
  const facce=[[[-C,YC-HC,C],[C,YC-HC,C]],[[C,YC-HC,-C],[-C,YC-HC,-C]],[[-C,YC-HC,-C],[-C,YC-HC,C]],[[C,YC-HC,C],[C,YC-HC,-C]]];
  for(const [a,b] of facce){
    // schermi rivolti fuori dal centro del cubo: si guardano dalla vasca e dalle tribune
    c.dipinto(quad([a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],YC+HC,b[2]],[a[0],YC+HC,a[2]]),CUBO,0xffffff,new THREE.Vector3(0,YC,0));
  }
  return {parti:c.parti(),lontano,vicino,nome:'Impianto — grande arena: gradinate, led, fari e maxischermo'};
}

// ---------- piscina storica: volta a botte, lucernario e finestroni ad arco ----------
function storica(PX,PZ){
  const CELLE={pavimento:[0,0],zoccolo:[1,0],stucco:[2,0],volta:[3,0],pilastro:[0,1],cornice:[1,1]};
  const vicino=atlanteVicino(CELLE,{
    pavimento:(x,w)=>{ for(let r=0;r<4;r++) for(let q=0;q<4;q++){ x.fillStyle=(r+q)%2?'#c46a43':'#efdcb8'; x.fillRect(q*32,r*32,32,32); } grana(x,w,w,61,'rgba(255,255,255,.15)','rgba(60,30,10,.18)',300); },
    zoccolo:piastrelle('#2f6b4f','#1f4a36',16,67,0.12), stucco:intonaco('#ecdcbc',71),
    volta:(x,w)=>{ x.fillStyle='#e6d4b0'; x.fillRect(0,0,w,w); for(const [a,b] of [[8,8],[72,8],[8,72],[72,72]]){ x.fillStyle='#cdb68d'; x.fillRect(a,b,48,48); x.fillStyle='#f3e6c9'; x.fillRect(a+6,b+6,36,36); x.fillStyle='rgba(120,90,50,.18)'; x.fillRect(a+6,b+36,36,6); } },
    pilastro:(x,w)=>{ x.fillStyle='#f0e2c4'; x.fillRect(0,0,w,w); for(let i=12;i<w;i+=26){ x.fillStyle='#d5c19b'; x.fillRect(i,0,8,w); x.fillStyle='#fbf2dd'; x.fillRect(i+8,0,3,w); } },
    cornice:tinta('#d8c49c'),
  });
  const lontano=tela(L,A), x=pennello(lontano);
  const ARCO=[0,0,1024,600], LUCE=[1032,0,1016,300], LUNETTA=[1032,308,1016,508];
  finestre(x,ARCO,6,{telaio:'#5b4a37',vetro:'#cfe6ee',cielo:'#f6fbff',arco:true,montanti:2});
  x.fillStyle='#4e4336'; x.fillRect(...LUCE);
  for(let i=0;i<16;i++) for(let r=0;r<3;r++){ const g=x.createLinearGradient(0,LUCE[1],0,LUCE[1]+LUCE[3]); g.addColorStop(0,'#f8fcff'); g.addColorStop(1,'#cfe5ee'); x.fillStyle=g; x.fillRect(LUCE[0]+i*LUCE[2]/16+5,LUCE[1]+r*LUCE[3]/3+5,LUCE[2]/16-10,LUCE[3]/3-10); }
  { // lunetta: mezzo cerchio a raggiera, il resto trasparente
    const [lx,ly,lw,lh]=LUNETTA, cx=lx+lw/2, cy=ly+lh, r=Math.min(lw/2,lh)-6;
    x.save(); x.beginPath(); x.arc(cx,cy,r,Math.PI,0); x.closePath(); x.clip();
    const g=x.createRadialGradient(cx,cy,r*0.1,cx,cy,r); g.addColorStop(0,'#fdfdf6'); g.addColorStop(1,'#cde3ec'); x.fillStyle=g; x.fillRect(lx,ly,lw,lh);
    x.strokeStyle='#5b4a37'; x.lineWidth=12; x.beginPath(); for(let k=0;k<=8;k++){ const a=Math.PI+k*Math.PI/8; x.moveTo(cx,cy); x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r); }
    x.moveTo(cx+r*0.45,cy); x.arc(cx,cy,r*0.45,0,Math.PI,true); x.stroke(); x.lineWidth=18; x.beginPath(); x.arc(cx,cy,r-4,Math.PI,0); x.stroke(); x.restore();
  }
  const c=costruttore(CELLE), X=27, Z=27, HM=11.3, FRECCIA=8.5, N=16;
  pavimento(c,PX,PZ,[X,-Z,Z],'pavimento','#ffffff',1.6);
  const lunghe=[[[-X,0,-Z],[X,0,-Z]],[[X,0,Z],[-X,0,Z]]], corte=[[[-X,0,Z],[-X,0,-Z]],[[X,0,-Z],[X,0,Z]]];
  for(const [a,b] of [...lunghe,...corte]){
    const fascia=(y0,y1)=>quad([a[0],y0,a[2]],[b[0],y0,b[2]],[b[0],y1,b[2]],[a[0],y1,a[2]]), L2=lato(a,b);
    c.muro(fascia(0.3,2.4),'zoccolo','#ffffff',1.2,1.2,L2,2.1);
    c.muro(fascia(2.4,HM-0.6),'stucco','#ffffff',3,3,L2,HM-3);
    c.muro(fascia(HM-0.6,HM),'cornice','#ffffff',2,2,L2,0.6);
  }
  // finestroni: sei per lato lungo, due per lato corto, fra pilastri
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const fx=-X+X/6+i*(2*X)/6, z=s*(Z-0.06), w=3.6;
      c.dipinto(quad([fx-w/2,3.4,z],[fx+w/2,3.4,z],[fx+w/2,10.2,z],[fx-w/2,10.2,z]),[ARCO[0]+i*ARCO[2]/6,ARCO[1],ARCO[2]/6,ARCO[3]]);
    }
    for(let i=0;i<=6;i++) scatola(c,0.9,HM-2.4,0.45,-X+i*(2*X)/6,2.4+(HM-2.4)/2,s*(Z-0.22),'pilastro','#ffffff',1.2);
    for(let i=0;i<2;i++){
      const fz=-Z/2+i*Z, xw=s*(X-0.06);
      c.dipinto(quad([xw,3.4,fz-1.8],[xw,3.4,fz+1.8],[xw,10.2,fz+1.8],[xw,10.2,fz-1.8]),[ARCO[0]+(i*2+1)*ARCO[2]/6,ARCO[1],ARCO[2]/6,ARCO[3]]);
    }
  }
  // volta a botte lungo x: archi di cerchio nel piano (z, y); le quattro strisce centrali sono il lucernario
  const R=(Z*Z+FRECCIA*FRECCIA)/(2*FRECCIA), yc=HM+FRECCIA-R, ang0=Math.asin(Z/R);
  const punto=t=>{ const a=-ang0+2*ang0*t; return [R*Math.sin(a),yc+R*Math.cos(a)]; };
  for(let i=0;i<N;i++){
    const [z0,y0]=punto(i/N), [z1,y1]=punto((i+1)/N), g=quad([-X,y0,z0],[X,y0,z0],[X,y1,z1],[-X,y1,z1]);
    if(i>=N/2-2&&i<N/2+2) c.dipinto(g,[LUCE[0]+(i-N/2+2)*LUCE[2]/4,LUCE[1],LUCE[2]/4,LUCE[3]]);
    else c.muro(g,'volta','#ffffff',2.4,2.4,2*X,Math.hypot(z1-z0,y1-y0));
  }
  // lunette sui lati corti: ventaglio sotto la volta con la finestra a raggiera
  for(const s of [-1,1]){
    const pos=[], uv=[];
    for(let i=0;i<N;i++){
      const [z0,y0]=punto(i/N), [z1,y1]=punto((i+1)/N);
      pos.push(s*X,HM,0, s*X,y0,z0, s*X,y1,z1);
      uv.push(0.5,0, 0.5+z0/(2*Z),(y0-HM)/FRECCIA, 0.5+z1/(2*Z),(y1-HM)/FRECCIA);
    }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    if(s<0){ const p=g.attributes.position; for(let k=0;k<p.count;k+=3){ for(const ax of ['X','Y','Z']){ const t=p['get'+ax](k+1); p['set'+ax](k+1,p['get'+ax](k+2)); p['set'+ax](k+2,t); } }
      const u=g.attributes.uv; for(let k=0;k<u.count;k+=3){ for(const ax of ['X','Y']){ const t=u['get'+ax](k+1); u['set'+ax](k+1,u['get'+ax](k+2)); u['set'+ax](k+2,t); } } }
    g.computeVertexNormals();
    c.muro(g,'stucco','#f4e8cf',1/6,1/6,1,1);
    const xw=s*(X-0.06), rL=FRECCIA*0.86;
    c.dipinto(quad([xw,HM,-rL*1.95/2*1.02],[xw,HM,rL*1.95/2*1.02],[xw,HM+rL,rL*1.95/2*1.02],[xw,HM+rL,-rL*1.95/2*1.02]),LUNETTA);
  }
  return {parti:c.parti(),lontano,vicino,nome:'Impianto — piscina storica: volta, lucernario, finestroni e pilastri'};
}

// ---------- stadio del nuoto: all'aperto, tribune su tutti i lati ----------
function stadio(PX,PZ){
  const CELLE={cemento:[0,0],parete:[1,0],membrana:[2,0],acciaio:[3,0]};
  const vicino=atlanteVicino(CELLE,{
    cemento:(x,w)=>{ intonaco('#c3c7c4',81)(x,w); x.fillStyle='rgba(0,0,0,.12)'; x.fillRect(0,w-2,w,2); x.fillRect(w-2,0,2,w); },
    parete:intonaco('#5d6a78',83,'#4a5562'), membrana:(x,w)=>{ x.fillStyle='#f3f5f4'; x.fillRect(0,0,w,w); x.fillStyle='#d5dbdc'; for(let i=0;i<w;i+=32) x.fillRect(i,0,3,w); },
    acciaio:tinta('#e8ecef'),
  });
  const lontano=tela(L,A), x=pennello(lontano);
  const BASSO=[0,0,L,300], ALTO=[0,308,L,300], CARTELLI=[0,616,L,64], FARO=[0,688,96,96];
  const maglie=['#1d5bb5','#f2f2f2','#f2b705','#d83949','#20a098','#ffffff','#2a2a2a','#f08a24'];
  folla(x,BASSO,{righe:18,sedile:'#2357a8',seme:301,densita:0.84,maglie});
  folla(x,ALTO,{righe:18,sedile:'#2f6cc4',seme:709,densita:0.8,maglie,veloAlto:'rgba(10,20,40,.55)'});
  nastroPubblicita(x,CARTELLI,[['#0e3f8a','#ffffff'],['#f2b705','#0e2a5a']],'WATERPOLO 7',16);
  faro(x,FARO[0]+48,FARO[1]+48,46,'#fffbe8');
  dipingiCielo(x);
  const c=costruttore(CELLE);
  const I=[32,-31,33], M=[50,-49,51], Mf=[51.5,-50.5,52.5], E=[64,-63,65], ER=[54,-53,55];
  pavimento(c,PX,PZ,I,'cemento','#ffffff',3);
  for(const f of anello(I,0.3,I,1.8)) c.muro(quad(...f),'parete','#ffffff',2,2,lato(f[0],f[1]),1.5);
  for(const f of anello([I[0]-0.05,I[1]+0.05,I[2]-0.05],0.5,[I[0]-0.05,I[1]+0.05,I[2]-0.05],1.6)) c.dipinto(quad(...f),CARTELLI);
  for(const f of anello(I,1.8,M,14)) for(const g of strisce(...f,6)) c.dipinto(g,BASSO);
  for(const f of anello(M,14,M,15.4)) c.muro(quad(...f),'parete','#ffffff',2,2,lato(f[0],f[1]),1.4);
  for(const f of anello(M,15.4,Mf,15.4)) c.muro(quad(...f),'cemento','#ffffff',2,2,lato(f[0],f[1]),1.5);
  for(const f of anello(Mf,15.4,E,30)) for(const g of strisce(...f,6)) c.dipinto(g,ALTO);
  for(const f of anello(E,30,E,34)) c.muro(quad(...f),'acciaio','#ffffff',3,3,lato(f[0],f[1]),4);
  for(const f of anello(ER,33.2,E,34)) c.muro(quad(...f),'membrana','#ffffff',4,4,lato(f[0],f[1]),lato(f[1],f[2]));
  // fari sotto il bordo del tetto, otto per lato lungo e cinque per lato corto
  const fari=(a,b,n)=>{ for(let i=0;i<n;i++){ const t=(i+0.5)/n, px=a[0]+(b[0]-a[0])*t, pz=a[2]+(b[2]-a[2])*t; c.dipinto(quad([px-0.9,33.1,pz+0.9],[px+0.9,33.1,pz+0.9],[px+0.9,33.1,pz-0.9],[px-0.9,33.1,pz-0.9]),FARO); } };
  fari([-ER[0],0,ER[1]+0.6],[ER[0],0,ER[1]+0.6],8); fari([-ER[0],0,ER[2]-0.6],[ER[0],0,ER[2]-0.6],8);
  fari([-ER[0]+0.6,0,ER[1]+6],[-ER[0]+0.6,0,ER[2]-6],5); fari([ER[0]-0.6,0,ER[1]+6],[ER[0]-0.6,0,ER[2]-6],5);
  c.cielo();
  return {parti:c.parti(),lontano,vicino,nome:'Impianto — stadio del nuoto: tribune intorno, tetto, fari e cielo'};
}

export const SALE=Object.freeze({ palazzetto, arena:grandeArena, storica, stadio });
export function creaSala(scene,tipo,PX,PZ,tempo){
  return creaDintorniDa(scene,PX,PZ,tempo,SALE[tipo](PX,PZ));
}

export { quad, costruttore, pavimento, scatola, atlanteVicino, piastrelle, intonaco, lamiera, folla, finestre };
