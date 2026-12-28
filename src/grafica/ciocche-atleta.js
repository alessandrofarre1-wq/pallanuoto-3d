import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bordo inferiore misurato sull'atlante del GLB. Zero è il centro della nuca,
// gli angoli estremi terminano dietro le conchiglie. Tutte le quote sono metri.
const ciocche = [
  [-1.24,.050,.0048,-.14],[-1.13,.076,.0059,.13,1.08],[-.97,.071,.0054,-.32],
  [-.80,.052,.0090,-.23],[-.62,.077,.0093,.18],[-.47,.085,.0056,.31],
  [-.30,.060,.0102,.16],[-.12,.071,.0061,-.28],[.04,.086,.0095,-.34],
  [.19,.050,.0071,-.28],[.32,.062,.0036,-.15,.85],[.48,.081,.0099,-.30],
  [.64,.056,.0080,.05],[.79,.070,.0064,.31],[.92,.082,.0052,.18],
  [1.09,.088,.0064,-.17,1.12],[1.22,.054,.0055,-.12]
];

function centroCiocca(angolo, lunghezza, curva, riccio, t, media) {
  const lato=Math.abs(angolo), onda=Math.sin(Math.PI*t), scala=media ? .56 : 1;
  let a=angolo-.14*angolo*t+curva*onda+.11*Math.sin(2*Math.PI*t+angolo)*t;
  let discesa=t, distacco=0;
  if(riccio && t>.38){
    // Un riccio gira prima verso il basso, poi di lato e infine risale:
    // il mezzo anello si legge anche di profilo contro il bordo del collo.
    const arco=Math.PI*riccio, fase=arco*(t-.38)/.62;
    discesa=.38+.62*Math.sin(fase)/arco;
    distacco=.0068*scala*(1.-Math.cos(fase));
    a-=Math.sign(angolo)*.118*scala*(1.-Math.cos(fase));
  }
  const quota=1.558-.008*lato*lato-scala*lunghezza*discesa;
  // La radice nasce sotto la calotta. Il ventre scende sulla nuca e
  // si allontana dal collo dove questo si allarga verso il trapezio.
  const r=.079+.005*lato*lato+.006*onda+distacco
    +(.010+.032*lato*lato)*Math.min(1,Math.max(0,(1.527-quota)/.065));
  return new THREE.Vector3(-.004+r*Math.sin(a),quota,-.041-r*Math.cos(a));
}

function anelli(angolo,lunghezza,raggio,curva,riccio,sezioni,media) {
  const larghezza=new THREE.Vector3(Math.cos(angolo),0,Math.sin(angolo)), anelli=[];
  const centro=t=>centroCiocca(angolo,lunghezza,curva,riccio,t,media);
  for(let i=0;i<=sezioni;i++){
    const t=i/sezioni, p=centro(t), tangente=centro(Math.min(t+.007,1)).sub(centro(Math.max(t-.007,0))).normalize();
    // Trasporto la sezione lungo la curva: una punta che risale conserva
    // spessore anche quando la tangente diventa orizzontale.
    larghezza.addScaledVector(tangente,-larghezza.dot(tangente)).normalize();
    const esterno=larghezza.clone().cross(tangente).normalize();
    let profilo=(.95+.19*Math.sin(Math.PI*t))*(1-.98*t**1.65);
    if(riccio)profilo*=1-.63*THREE.MathUtils.smoothstep(t,.30,.79);
    anelli.push({centro:p,largo:larghezza.clone().multiplyScalar(raggio*profilo),spesso:esterno.multiplyScalar(.39*raggio*profilo)});
  }
  return anelli;
}

const geometrie=new Map();
function cioccheRiposo(dettaglio='vicino') {
  if(geometrie.has(dettaglio))return geometrie.get(dettaglio);
  const tv=dettaglio==='tv', lontana=dettaglio==='lontano';
  const posizioni=[], medie=[], uv=[], indici=[];
  const lati=tv||lontana?3:4;
  for(const [numero,[angolo,lunghezza,raggio,curva,riccio]] of ciocche.entries()){
    // In ripresa TV si conservano i tre ricci e i ciuffi che disegnano il
    // bordo della nuca. La loro posizione coincide con quella del primo piano.
    if(tv && !riccio && raggio<.0079)continue;
    if(lontana && !riccio && raggio<.006)continue;
    const sezioni=tv?(riccio?4:2):lontana?(riccio?6:3):(riccio?13:5);
    const inizio=posizioni.length/3;
    const lungo=anelli(angolo,lunghezza,raggio,curva,riccio,sezioni,false);
    const medio=anelli(angolo,lunghezza,raggio,curva,riccio,sezioni,true);
    for(let i=0;i<=sezioni;i++){
      const t=i/sezioni;
      for(let j=0;j<lati;j++){
        const theta=2*Math.PI*j/lati;
        const punto=o=>o.centro.clone().addScaledVector(o.largo,Math.cos(theta)).addScaledVector(o.spesso,Math.sin(theta));
        const pos=punto(lungo[i]);
        posizioni.push(...pos.toArray());
        medie.push(...punto(medio[i]).sub(pos).toArray());
        uv.push(2+numero+.5+.40*Math.cos(theta),t);
        if(i<sezioni){
          const k=inizio+i*lati+j, prossimo=inizio+i*lati+(j+1)%lati;
          indici.push(k,k+lati,prossimo,prossimo,k+lati,prossimo+lati);
        }
      }
    }
  }
  const geometria=new THREE.BufferGeometry();
  geometria.setIndex(indici);
  geometria.setAttribute('position',new THREE.Float32BufferAttribute(posizioni,3));
  geometria.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometria.setAttribute('accorciaCiocca',new THREE.Float32BufferAttribute(medie,3));
  geometria.computeVertexNormals();
  geometrie.set(dettaglio,geometria);
  return geometria;
}

// Le ciocche condividono la chiamata di disegno del numero sul modello vivo.
export function geometrieNumeroECiocche(numero,inversaTesta) {
  const rotazione=new THREE.Matrix3().setFromMatrix4(inversaTesta);
  numero.setAttribute('accorciaCiocca',new THREE.Float32BufferAttribute(new Float32Array(3*numero.attributes.position.count),3));
  function unisci(dettaglio){
    const capelli=cioccheRiposo(dettaglio).clone().applyMatrix4(inversaTesta);
    capelli.attributes.accorciaCiocca.applyMatrix3(rotazione);
    return mergeGeometries([numero,capelli]);
  }
  numero.computeBoundingSphere();
  return [numero,unisci('tv'),unisci('vicino')];
}

export const luceCapelli = `
  vec3 capelliBagnati(vec3 pigmento,vec2 uvCiocca) {
    float ciuffo=floor(uvCiocca.x), attraverso=fract(uvCiocca.x);
    float fase=4.5*attraverso+.16*sin(3.2*uvCiocca.y+ciuffo);
    float vicino=1.-smoothstep(.15,.55,fwidth(fase));
    float fili=.5+.5*cos(6.28318*fase);
    float fibra=.64+.15*fract(ciuffo*.618)+vicino*(.21*fili*fili-.07);
    return pigmento*fibra*mix(.53,.82,smoothstep(.05,.70,uvCiocca.y));
  }
`;

const selezioni=new WeakMap(), centroCalotta=new THREE.Vector3();
export function numeroECiocche(varianti,texture,stile,pigmento){
  const mat=new THREE.MeshStandardMaterial({map:texture,transparent:true,roughness:.55,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false});
  mat.onBeforeCompile=sh=>{
    sh.uniforms.stileChioma=stile;sh.uniforms.tintaChioma=pigmento;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 accorciaCiocca; uniform float stileChioma; varying vec2 uvRiccio;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nuvRiccio=uv; if(uv.x>1.5 && stileChioma<1.5)transformed+=accorciaCiocca;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 tintaChioma; varying vec2 uvRiccio;\n'+luceCapelli)
      .replace('#include <map_fragment>',`if(uvRiccio.x>1.5) diffuseColor=vec4(capelliBagnati(tintaChioma,uvRiccio),1.);
        else{
          #include <map_fragment>
        }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(uvRiccio.x>1.5)roughnessFactor=.36;');
  };
  const mesh=new THREE.Mesh(varianti[0],mat);
  mesh.userData.cioccheAtleta=true;
  selezioni.set(mesh,{varianti,stile,dettaglio:2});
  return mesh;
}

export function aggiornaStileCiocche(mesh){
  const {varianti,stile,dettaglio}=selezioni.get(mesh);
  mesh.geometry=varianti[stile.value>0 ? dettaglio : 0];
}

// Le matrici sono quelle aggiornate dalla regia prima del conteggio dei
// triangoli. La proiezione include il ritaglio ottico e lo zoom del replay.
export function aggiornaCioccheInquadratura(mesh,camera,altezzaCSS){
  const selezione=selezioni.get(mesh);
  if(!selezione)return;
  if(selezione.stile.value>0 && altezzaCSS>0){
    const testa=selezione.varianti[0].boundingSphere;
    centroCalotta.copy(testa.center).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    const profondita=camera.isPerspectiveCamera ? Math.max(camera.near,-centroCalotta.z) : 1;
    const diametro=testa.radius*mesh.matrixWorld.getMaxScaleOnAxis()*camera.projectionMatrix.elements[5]*altezzaCSS/profondita;
    // Sotto otto pixel il singolo ciuffo è largo una frazione di pixel.
    // L'isteresi mantiene stabile la scelta durante la nuotata e gli zoom.
    const vicino=selezione.dettaglio===2 ? 36 : 44;
    const largo=selezione.dettaglio===0 ? 9 : 7;
    selezione.dettaglio=diametro>=vicino ? 2 : diametro>=largo ? 1 : 0;
  }
  aggiornaStileCiocche(mesh);
}

// Nelle sei pose della panchina le ciocche ruotano con la testa. Traslazione
// e morph si leggono da un punto della cuffia sopra la nuca, lontano dalla mimica.
export function ciocchePanchina(giocatore,lontana) {
  const testa=giocatore.geometry, riposo=testa.attributes._riposo;
  const ancora=new THREE.Vector3(), punto=new THREE.Vector3(), riferimento=new THREE.Vector3(-.004,1.69,-.14);
  let indice=0, distanza=Infinity;
  for(let i=0;i<riposo.count;i++){
    punto.fromBufferAttribute(riposo,i).multiplyScalar(2);
    const d=punto.distanceToSquared(riferimento);
    if(d<distanza){indice=i;distanza=d;ancora.copy(punto);}
  }
  const sorgente=cioccheRiposo(lontana?'lontano':'vicino'), g=sorgente.clone(), corto=g.attributes.accorciaCiocca;
  const n=corto.count;
  const zona=new THREE.Float32BufferAttribute(new Float32Array(4*n),4);
  const disegno=new THREE.Float32BufferAttribute(new Float32Array(4*n),4);
  for(let i=0;i<n;i++){
    zona.setZ(i,2);disegno.setXYZ(i,corto.getX(i),corto.getY(i),corto.getZ(i));
  }
  g.setAttribute('zonaPanca',zona);g.setAttribute('disegnoPanca',disegno);
  g.setAttribute('voltoPanca',new THREE.Float32BufferAttribute(new Float32Array(2*n),2));
  g.setAttribute('riposoCavita',new THREE.Int16BufferAttribute(new Int16Array(4*n),4,true));
  g.deleteAttribute('accorciaCiocca');
  const baseAncora=new THREE.Vector3().fromBufferAttribute(testa.attributes.position,indice),verso=new THREE.Vector3();
  g.morphTargetsRelative=true;
  for(const [pose,basi] of giocatore.userData.basiForma.entries()){
    const rotazione=new THREE.Matrix3().fromArray(basi[0]), luogo=baseAncora.clone();
    if(pose)luogo.add(punto.fromBufferAttribute(testa.morphAttributes.position[pose-1],indice));
    for(const nome of ['position','normal']){
      const at=sorgente.attributes[nome], out=at.clone();
      for(let i=0;i<n;i++){
        punto.fromBufferAttribute(at,i);
        if(nome==='position')punto.sub(ancora).applyMatrix3(rotazione).add(luogo);
        else punto.applyMatrix3(rotazione).normalize();
        if(pose)punto.sub(verso.fromBufferAttribute(g.attributes[nome],i));
        out.setXYZ(i,punto.x,punto.y,punto.z);
      }
      if(!pose){g.setAttribute(nome,out);g.morphAttributes[nome]=[];}
      else g.morphAttributes[nome].push(out);
    }
  }
  return g;
}
