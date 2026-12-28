// Node puro: la finitura cambia i riflessi, con geometria/UV e atlante originali.
// La compilazione WebGL e le fotografie restano nelle prove grafiche integrate.
// Uso: node tests/arena-materiali-v096.mjs
import './gradinate-coperte.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as THREE from 'three';

// Il disegno 2D non serve a misurare i buffer o a trasformare lo shader.
// Il mock conserva dimensioni e chiamate richieste senza aprire un browser.
globalThis.window={};
const contesto=new Proxy({}, {
  get:(target,nome)=>nome==='createLinearGradient'?()=>({addColorStop(){}}):target[nome]??(()=>{}),
  set:(target,nome,valore)=>(target[nome]=valore,true),
});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>contesto})};
const { creaArena, creaCorde }=await import('../src/grafica/arena.js');
const scena=new THREE.Scene(), arena=creaArena(scena,15,12.5);
const g=arena.geometry, m=arena.material;

assert.equal(scena.children.length,1,'arena ancora disegnata come una sola mesh');
assert.equal(g.groups.length,0,'nessun gruppo che richieda un materiale aggiuntivo');
assert.equal(g.index,null,'facce separate: le finiture non si mescolano fra tessere');
assert.equal(g.attributes.position.count,5736,'1912 triangoli di arena con tavolo attrezzato e sedute');
assert.deepEqual([m.map.image.width,m.map.image.height],[1024,1024],'stesso atlante 1024²');
assert.equal(m.forceSinglePass,true,'nessun secondo passaggio delle superfici doppie');
assert.equal(m.side,THREE.DoubleSide);
assert.equal(m.alphaTest,.35,'ritagli di pubblico e sedute conservati');
assert.equal(m.specular.getHex(),0x263c46,'colore comune del riflesso conservato');

const hash=createHash('sha256');
for(const nome of ['position','normal','uv','aRettangolo']){
  const a=g.getAttribute(nome);
  hash.update(nome); hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
}
const sha256=hash.digest('hex');
assert.equal(sha256,'4af06bf22aac7ccbd2a8d48f584629288503f75288c65f313945676d5136f4bd',
  'posizioni, normali, UV e rettangoli verificati con attrezzatura della giuria v2.30');

const f=g.getAttribute('aFinitura'), rettangoli=g.getAttribute('aRettangolo'), tessere=new Map();
assert.equal(f.itemSize,2,'un esponente e una intensità per vertice');
assert.equal(f.count,g.attributes.position.count,'ogni vertice ha la propria finitura');
for(let i=0;i<f.count;i++){
  const valori=[f.getX(i),f.getY(i)];
  assert.ok(Number.isFinite(valori[0])&&valori[0]>=3&&valori[0]<=58,'esponente finito e contenuto');
  assert.ok(Number.isFinite(valori[1])&&valori[1]>.0&&valori[1]<=1.5,'speculare finito e contenuto');
  const rettangolo=[rettangoli.getX(i),rettangoli.getY(i),rettangoli.getZ(i),rettangoli.getW(i)].join(',');
  if(tessere.has(rettangolo)) assert.deepEqual(valori,tessere.get(rettangolo),'stessa tessera, stessa finitura');
  else tessere.set(rettangolo,valori);
  if(i%3) assert.deepEqual(valori,[f.getX(i-i%3),f.getY(i-i%3)],'nessuna sfumatura di materiale dentro un triangolo');
}
const finitura=(a,b,w,h)=>{
  const valori=tessere.get([a/1024,1-(b+h)/1024,w/1024,h/1024].join(','));
  assert.ok(valori,'tessera presente nella mesh');
  return valori;
};
const acciaio=finitura(770,346,76,72), griglia=finitura(514,2,252,252), bordo=finitura(2,2,252,252);
const cimasa=finitura(258,2,252,252), seduta=finitura(2,514,252,252), cemento=finitura(770,2,252,252);
const tappeto=finitura(946,434,76,76), teli=finitura(858,434,76,76);
assert.ok(acciaio[0]>seduta[0]&&acciaio[1]>seduta[1],'acciaio più lucido della scocca satinata');
assert.ok(seduta[1]>cimasa[1]&&cimasa[1]>bordo[1],'scocca, cimasa e pavimento distinti');
assert.ok(griglia[1]<seduta[1]&&griglia[1]>bordo[1],'griglia tecnica senza riflesso metallico eccessivo');
for(const opaco of [cemento,tappeto,teli]) assert.ok(opaco[0]<=5&&opaco[1]<.1,'cemento e tessuti quasi opachi');

const shader={vertexShader:THREE.ShaderLib.phong.vertexShader,fragmentShader:THREE.ShaderLib.phong.fragmentShader,uniforms:{}};
m.onBeforeCompile(shader);
assert.match(THREE.ShaderChunk.lights_phong_fragment,/BlinnPhongMaterial material;/,'contratto Three ancora disponibile');
assert.match(THREE.ShaderChunk.lights_phong_fragment,/material\.specularShininess = shininess;/);
assert.match(THREE.ShaderChunk.lights_phong_fragment,/material\.specularColor = specular;/);
assert.match(shader.vertexShader,/attribute vec2 aFinitura; varying vec2 vFinitura;/);
assert.match(shader.vertexShader,/vRettangolo=aRettangolo; vFinitura=aFinitura;/);
assert.match(shader.fragmentShader,/textureGrad\(map,vRettangolo\.xy\+fract\(vMapUv\)\*vRettangolo\.zw,[\s\S]*?dFdx\(vMapUv\)\*vRettangolo\.zw,dFdy\(vMapUv\)\*vRettangolo\.zw\)/,'ripetizione entro la tessera con mipmap continui anche sulla giunta');
assert.match(shader.fragmentShader,/#include <alphatest_fragment>/,'ritagli dell’atlante conservati');
const inizializza=shader.fragmentShader.indexOf('#include <lights_phong_fragment>');
const esponente=shader.fragmentShader.indexOf('material.specularShininess=vFinitura.x;');
const intensita=shader.fragmentShader.indexOf('material.specularColor*=vFinitura.y;');
const luci=shader.fragmentShader.indexOf('#include <lights_fragment_begin>');
assert.ok(inizializza>=0&&inizializza<esponente&&esponente<intensita&&intensita<luci,'finiture applicate dopo l’inizializzazione e prima delle luci');
assert.equal(m.customProgramCacheKey(),'arena-atlante-pietra-umida','la variante di pietra umida ha una propria chiave shader');
assert.match(shader.fragmentShader,/bagnato=1\.0-smoothstep\(fascia[^;]+bordo\);/, 'la fascia di transizione segue la distanza dal bordo');
assert.match(shader.fragmentShader,/material\.specularShininess\+=bagnato\*/, 'la superficie bagnata concentra il riflesso');
assert.deepEqual(shader.uniforms.uVascaArena.value.toArray(),[15,12.5],'la fascia bagnata parte dal limite fisico della vasca');

const nuovaScena=new THREE.Scene(),conPacchetto=creaArena(nuovaScena,15,12.5,{pubblicoPacchetto:true});
assert.equal(conPacchetto.geometry.attributes.position.count/3,1492,'arbitri e pubblico animati esterni alla mesh del tavolo e delle tribune');
assert.equal(nuovaScena.children.length,1,'gradoni e sedute adattate restano fusi nella stessa mesh');
const gradoni=conPacchetto.geometry.attributes;
const pedate=[];
for(let i=0;i<gradoni.position.count;i++){
  if(gradoni.position.getY(i)<.4||gradoni.normal.getY(i)<.99||
     gradoni.aRettangolo.getX(i)!==770/1024||gradoni.aRettangolo.getY(i)!==(1-254/1024))continue;
  assert.ok(Math.abs(gradoni.uv1.getX(i)-(.5+gradoni.position.getX(i)/54))<1e-6,'ombra della seduta posizionata in x');
  assert.ok(Math.abs(gradoni.uv1.getY(i)-(.5-gradoni.position.getZ(i)/57))<1e-6,'ombra della seduta posizionata in z');
  if(i%3===0){
    const vertici=[i,i+1,i+2].map(k=>new THREE.Vector3().fromBufferAttribute(gradoni.position,k));
    pedate.push(new THREE.Box3().setFromPoints(vertici));
  }
}
assert.equal(pedate.length,2*(8+3*2),'maschera di contatto sulle pedate di tutte e tre le tribune');
let mensole=0;
for(let i=0;i<gradoni.position.count;i++){
  if(gradoni.aRettangolo.getX(i)!==514/1024||gradoni.aRettangolo.getY(i)!==1-510/1024)continue;
  const vertici=Array.from({length:6},(_,j)=>new THREE.Vector3().fromBufferAttribute(gradoni.position,i+j));
  const ingombro=new THREE.Box3().setFromPoints(vertici),centro=ingombro.getCenter(new THREE.Vector3());
  const appoggio=pedate.some(({min,max})=>centro.x>=min.x&&centro.x<=max.x&&centro.z>=min.z&&centro.z<=max.z&&
    Math.abs(ingombro.min.y-max.y)<.008);
  assert.ok(appoggio,'i piedi delle scocche arrivano sulla pedata');
  mensole++;i+=5;
}
assert.equal(mensole,22,'tutti i pannelli con sedili, in tribuna e sulle testate, includono la mensola');
// I posti effettivi nelle testate sono in coordinate mondo. Su entrambe le
// facce della scocca il bacino deve cadere al centro dell'immagine, U = n + ½.
const { postiTridimensionali }=await import('../src/grafica/posti-pubblico.js');
let appoggi=0;
for(const p of postiTridimensionali().filter(p=>p.ry!==0)){
  for(let i=0;i<gradoni.position.count;i+=3){
    if(gradoni.aFinitura.getY(i)!==Math.fround(seduta[1]))continue;
    const vertici=[i,i+1,i+2],x=vertici.map(k=>gradoni.position.getX(k));
    if(Math.abs((Math.min(...x)+Math.max(...x))/2-p.x)>.25)continue;
    vertici.sort((a,b)=>gradoni.position.getZ(a)-gradoni.position.getZ(b));
    const a=vertici[0],b=vertici[2],za=gradoni.position.getZ(a),zb=gradoni.position.getZ(b);
    if(zb-za<12||p.z<za||p.z>zb)continue;
    const u=gradoni.uv.getX(a)+(gradoni.uv.getX(b)-gradoni.uv.getX(a))*(p.z-za)/(zb-za);
    assert.ok(Math.abs((u-.5)-Math.round(u-.5))<1e-4,'seduta e schienale centrati sullo stesso tifoso');
    appoggi++;
  }
}
assert.equal(appoggi,4*postiTridimensionali().filter(p=>p.ry!==0).length,'due triangoli per ciascuna faccia della scocca');
// Il campo in mare e le piscine con tetto proprio scelgono solo i triangoli utili.
const arenaGioco=conPacchetto.geometry;
conPacchetto.userData.mostraStruttura(true,true);
const selezione=arenaGioco.index;
assert.ok(selezione.count<gradoni.position.count&&arenaGioco.drawRange.start>0,'pontile: pensilina e bordo rimossi');
for(let i=1;i<selezione.count;i++) assert.ok(selezione.getX(i)>selezione.getX(i-1),'ordine dei vertici conservato');
conPacchetto.userData.mostraStruttura(true,false);
assert.equal(arenaGioco.drawRange.start,0,'piscina: bordo presente');
assert.equal(arenaGioco.index,selezione,'indice riutilizzato');
conPacchetto.userData.mostraStruttura(true,false,'foro-italico');
assert.ok(arenaGioco.index.count<selezione.count,'Foro coperto: testate libere per torre e porte');
assert.equal(arenaGioco.drawRange.start,0,'bordo storico presente lungo entrambi i lati');
const sedieVisibili=Array.from(arenaGioco.index.array).filter(
  i=>gradoni.aFinitura.getY(i)===Math.fround(seduta[1]));
assert.ok(sedieVisibili.length>0,'sedie in panchina presenti');
assert.ok(sedieVisibili.every(i=>gradoni.position.getZ(i)>-17),'nessuno schienale di stadio sui gradoni in pietra');
const indiciForo=arenaGioco.index.count;
conPacchetto.userData.mostraStruttura(true,false,'bianchi');
assert.ok(arenaGioco.index.count>indiciForo&&arenaGioco.index.count<selezione.count,
  'Bianchi: una sola tribuna con i propri seggiolini');
conPacchetto.userData.mostraStruttura(true,false,'due-lati');
assert.ok(arenaGioco.index.count<indiciForo,'Scandone: restano bordo e panchine, tutti i gradoni sono di proprietà della sala');
conPacchetto.userData.mostraStruttura(false,false);
assert.equal(arenaGioco.index,null,'arena originale ripristinata');
conPacchetto.geometry.dispose();conPacchetto.material.map.dispose();conPacchetto.material.dispose();
g.dispose(); m.map.dispose(); m.dispose();
console.log(`OK: arena 1 mesh / 1912 triangoli / atlante 1024²; ${tessere.size} tessere con finitura; buffer SHA256 ${sha256}; hook Phong compatibile.`);

// I terminali dei cavi devono raggiungersi, anche dove i rulli cambiano colore.
const { HL, HW, GW, LARGHEZZA_POZZETTO }=await import('../src/costanti.js');
const { puntoPozzetto, POZZETTO }=await import('../src/pozzetto.js');
const bordi=new THREE.Scene(), corde=creaCorde(bordi,15,12.5);
assert.equal(bordi.children.length,1,'tutte le corde in una sola mesh istanziata');
const cavi=new Map(), chiave=(asse,v)=>asse+v.toFixed(3);
for(let i=0;i<corde.count;i++){
  const m=new THREE.Matrix4();corde.getMatrixAt(i,m);
  const a=new THREE.Vector3(-.155,0,0).applyMatrix4(m), b=new THREE.Vector3(.155,0,0).applyMatrix4(m);
  const lungoX=Math.abs(a.x-b.x)>.01, asse=lungoX?'x':'z', k=chiave(asse,lungoX?a.z:a.x);
  const c=new THREE.Color();corde.getColorAt(i,c);
  if(!cavi.has(k))cavi.set(k,[]);
  cavi.get(k).push({da:Math.min(a[asse],b[asse]),a:Math.max(a[asse],b[asse]),colore:c.getHex()});
}
function continui(pezzi,inizio,fine){
  assert.ok(pezzi.length,'tratto presente');
  let punto=inizio;
  for(const p of pezzi.sort((a,b)=>a.da-b.da)){
    assert.ok(Math.abs(p.da-punto)<1e-4,'cavo continuo fino al modulo successivo');punto=p.a;
  }
  assert.ok(Math.abs(punto-fine)<1e-4,'cavo agganciato al limite');
}
for(const segno of [-1,1]){
  continui(cavi.get(chiave('x',segno*(HW+.2))),-15,15); // oltre entrambi gli incroci
  const fondo=cavi.get(chiave('z',segno*HL));
  continui(fondo.filter(p=>p.da<0),-12.5,-GW);
  continui(fondo.filter(p=>p.da>0),GW,12.5); // apertura libera fra i pali
  const P=puntoPozzetto({dir:-segno});
  const retro=HL+LARGHEZZA_POZZETTO, rosso=0xe73440;
  const ritorno=cavi.get(chiave('z',segno*retro));
  continui(ritorno,-12.5,-HW-.2);
  assert.ok(ritorno.every(p=>p.colore===rosso),'ritorno rosso fino alla parete');
  const laterale=cavi.get(chiave('x',-HW-.2));
  const bordo=laterale.filter(p=>{
    const oltreFondo=segno*(p.da+p.a)/2-HL;
    return oltreFondo>0&&oltreFondo<LARGHEZZA_POZZETTO;
  });
  continui(bordo,Math.min(segno*HL,segno*retro),Math.max(segno*HL,segno*retro));
  assert.ok(bordo.every(p=>p.colore===rosso),'il bordo rosso comincia esattamente sul fondo');
  assert.ok(!cavi.has(chiave('z',segno*(HL-LARGHEZZA_POZZETTO))),'nessuna seconda tasca davanti al fondo');
  assert.ok(segno*P.x-POZZETTO.arrivo>HL&&segno*P.x+POZZETTO.arrivo<retro&&
    P.z+POZZETTO.arrivo<-HW-.2&&P.z-POZZETTO.arrivo>-12.5,'intera zona di arrivo dietro il proprio fondo e dentro il pozzetto');
}
console.log(`Corde: ${corde.count} rulli, ${corde.geometry.attributes.position.count/3*corde.count} triangoli. Due pozzetti, quattro incroci e aperture delle porte verificati.`);
