// Node puro: la finitura cambia i riflessi, con geometria/UV e atlante originali.
// La compilazione WebGL e le fotografie restano nelle prove grafiche integrate.
// Uso: node tests/arena-materiali-v096.mjs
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
assert.equal(g.attributes.position.count,6576,'stessi 2192 triangoli dell’arena v0.96');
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
assert.equal(sha256,'bdd959321604ac373f48d6ef5838530d899db910f8b499eef097680d5c1659a7',
  'posizioni, normali, UV e rettangoli identici alla base 104e458');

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

const shader={vertexShader:THREE.ShaderLib.phong.vertexShader,fragmentShader:THREE.ShaderLib.phong.fragmentShader};
m.onBeforeCompile(shader);
assert.match(THREE.ShaderChunk.lights_phong_fragment,/BlinnPhongMaterial material;/,'contratto Three ancora disponibile');
assert.match(THREE.ShaderChunk.lights_phong_fragment,/material\.specularShininess = shininess;/);
assert.match(THREE.ShaderChunk.lights_phong_fragment,/material\.specularColor = specular;/);
assert.match(shader.vertexShader,/attribute vec2 aFinitura; varying vec2 vFinitura;/);
assert.match(shader.vertexShader,/vRettangolo=aRettangolo; vFinitura=aFinitura;/);
assert.match(shader.fragmentShader,/texture2D\(map,vRettangolo\.xy\+fract\(vMapUv\)\*vRettangolo\.zw\)/,'ripetizione entro la tessera conservata');
assert.match(shader.fragmentShader,/#include <alphatest_fragment>/,'ritagli dell’atlante conservati');
const inizializza=shader.fragmentShader.indexOf('#include <lights_phong_fragment>');
const esponente=shader.fragmentShader.indexOf('material.specularShininess=vFinitura.x;');
const intensita=shader.fragmentShader.indexOf('material.specularColor*=vFinitura.y;');
const luci=shader.fragmentShader.indexOf('#include <lights_fragment_begin>');
assert.ok(inizializza>=0&&inizializza<esponente&&esponente<intensita&&intensita<luci,'finiture applicate dopo l’inizializzazione e prima delle luci');
assert.equal(m.customProgramCacheKey(),'arena-atlante-finiture-v096','cache aggiornata con il nuovo attributo');

const nuovaScena=new THREE.Scene(),conPacchetto=creaArena(nuovaScena,15,12.5,{pubblicoPacchetto:true});
assert.equal(conPacchetto.geometry.attributes.position.count/3,1772,'v097: 1804 meno32tri dei sedili nelle file vuote davanti alle gambe; pubblico e arbitri statici rimossi');
assert.equal(nuovaScena.children.length,1,'gradoni e sedute adattate restano fusi nella stessa mesh');
conPacchetto.geometry.dispose();conPacchetto.material.map.dispose();conPacchetto.material.dispose();
g.dispose(); m.map.dispose(); m.dispose();
console.log(`OK: arena 1 mesh / 2192 triangoli / atlante 1024²; ${tessere.size} tessere con finitura; buffer SHA256 ${sha256}; hook Phong compatibile.`);

// I terminali dei cavi devono raggiungersi, anche dove i rulli cambiano colore.
const { HL, HW, GW }=await import('../src/costanti.js');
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
  const ritorno=cavi.get(chiave('z',segno*(HL-1.7)));
  continui(ritorno,-12.5,-HW-.2);
  assert.ok(ritorno.every(p=>p.colore===0xe73440),'ritorno rosso fino alla parete');
  assert.ok(Math.abs(P.x)+POZZETTO.arrivo<HL&&Math.abs(P.x)-POZZETTO.arrivo>HL-1.7&&
    P.z+POZZETTO.arrivo<-HW-.2&&P.z-POZZETTO.arrivo>-12.5,'intera zona di arrivo dell’espulso dentro il pozzetto');
}
console.log(`Corde: ${corde.count} rulli, ${corde.geometry.attributes.position.count/3*corde.count} triangoli. Due pozzetti, quattro incroci e aperture delle porte verificati.`);
