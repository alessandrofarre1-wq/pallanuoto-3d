import * as THREE from 'three';
import { aggiornaCioccheInquadratura } from './ciocche-atleta.js';

// Il corpo completo rimane nella scena. Cambia soltanto il limite usato dal
// normale frustum culling di Three, senza scorrere i vertici deformati ogni frame.
const corpi = new WeakMap();
const geometrie = new WeakMap();
const punto = new THREE.Vector3();
const inversa = new THREE.Matrix4();
const prefisso = new THREE.Matrix4();
const matriceOsso = new THREE.Matrix4();
const sferaOsso = new THREE.Sphere();
const proiezione = new THREE.Matrix4();
const frustum = new THREE.Frustum();
const MARGINE_SUPERFICIE = 0.12;

function matriceValida(matrice) {
  const e = matrice.elements, det = matrice.determinant();
  return e.every(Number.isFinite) && Number.isFinite(det) && det !== 0 && e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1;
}

// Le colonne ortogonali hanno come norma massima la scala maggiore. Una
// gerarchia con scala non uniforme e rotazioni può introdurre shear: in quel
// caso la norma di Frobenius limita sempre la dilatazione di qualunque vettore.
function scalaMassima(matrice) {
  const e = matrice.elements;
  const a = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
  const b = e[4] * e[4] + e[5] * e[5] + e[6] * e[6];
  const c = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
  const ab = e[0] * e[4] + e[1] * e[5] + e[2] * e[6];
  const ac = e[0] * e[8] + e[1] * e[9] + e[2] * e[10];
  const bc = e[4] * e[8] + e[5] * e[9] + e[6] * e[10];
  const tolleranza = Math.max(a, b, c) * 1e-12;
  return Math.sqrt(Math.abs(ab) <= tolleranza && Math.abs(ac) <= tolleranza && Math.abs(bc) <= tolleranza ? Math.max(a, b, c) : a + b + c);
}

function firmaAttributi(geometria) {
  const a = geometria.attributes;
  return [a.position, a.position?.version, a.skinIndex, a.skinIndex?.version, a.skinWeight, a.skinWeight?.version];
}

function stessiAttributi(firma, geometria) {
  const a = geometria.attributes;
  return firma[0] === a.position && firma[1] === a.position?.version && firma[2] === a.skinIndex && firma[3] === a.skinIndex?.version && firma[4] === a.skinWeight && firma[5] === a.skinWeight?.version;
}

function preparaLimite(maglia) {
  const geometria = maglia.geometry, scheletro = maglia.skeleton;
  const firma = firmaAttributi(geometria);
  let cache = geometrie.get(geometria);
  if (!cache || !stessiAttributi(cache.firma, geometria)) {
    cache = { firma, bind: new Map() };
    geometrie.set(geometria, cache);
  }
  // I quattordici cloni condividono la geometria e gli inverse bind. Questa
  // chiave si costruisce soltanto al caricamento/cambio del rig, non per frame.
  const chiave = JSON.stringify([maglia.bindMatrix.elements, ...scheletro.boneInverses.map(m => m.elements)]);
  if (cache.bind.has(chiave)) return cache.bind.get(chiave);
  const dati = { geometria, firma, raggi: new Float64Array(scheletro.bones.length).fill(-1), validi: true, sommaMax: 1, erroreSomma: 0 };
  cache.bind.set(chiave, dati);
  const [posizione, , indici, , pesi] = firma;
  dati.validi = !!posizione && !!indici && !!pesi && indici.itemSize === 4 && pesi.itemSize === 4 && indici.count >= posizione.count && pesi.count >= posizione.count && matriceValida(maglia.bindMatrix) && scheletro.boneInverses.length === dati.raggi.length;
  for (const m of scheletro.boneInverses) dati.validi &&= matriceValida(m);
  if (!dati.validi) return dati;
  const trasformazioni = scheletro.boneInverses.map(m => new THREE.Matrix4().multiplyMatrices(m, maglia.bindMatrix));
  const vertice = new THREE.Vector3();
  for (let i = 0; i < posizione.count; i++) {
    vertice.fromBufferAttribute(posizione, i);
    let somma = 0;
    for (let j = 0; j < 4; j++) {
      const peso = pesi.getComponent(i, j), osso = indici.getComponent(i, j);
      if (!Number.isFinite(peso) || peso < 0 || !Number.isInteger(osso) || osso < 0 || osso >= dati.raggi.length) { dati.validi = false; return dati; }
      somma += peso;
      if (peso === 0) continue;
      // Ogni vertice deformato è una combinazione convessa dei punti delle
      // influenze. Ciascun punto rimane nella sfera locale del proprio osso.
      punto.copy(vertice).applyMatrix4(trasformazioni[osso]);
      const raggio = punto.length();
      if (!Number.isFinite(raggio)) { dati.validi = false; return dati; }
      dati.raggi[osso] = Math.max(dati.raggi[osso], raggio);
    }
    if (Math.abs(somma - 1) > 1e-4) { dati.validi = false; return dati; }
    dati.sommaMax = Math.max(dati.sommaMax, somma);
    dati.erroreSomma = Math.max(dati.erroreSomma, Math.abs(somma - 1));
  }
  return dati;
}

function datiCorpo(R) {
  const g = R.g, corpo = R.corpo;
  let dati = corpi.get(R);
  // Il GLB arriva asincrono e le sostituzioni possono cambiare il rig. Il resto
  // dell'albero rimane stabile: non serve un traverse per atleta a ogni frame.
  if (!dati || dati.g !== g || dati.corpo !== corpo || dati.radice !== corpo?.radice || dati.figli !== g.children.length) {
    const maglie = [];
    g.traverse(o => {
      if (!o.isSkinnedMesh) return;
      maglie.push({ oggetto: o, scheletro: o.skeleton, limite: preparaLimite(o), sfera: new THREE.Sphere() });
    });
    dati = { g, corpo, radice: corpo?.radice, figli: g.children.length, maglie };
    corpi.set(R, dati);
  }
  return dati;
}

const radiceDi = o => { while (o.parent) o = o.parent; return o; };

function aggiornaGiocatore(p, scena) {
  const R = p?.mesh;
  if (!R?.g) return;
  const dati = datiCorpo(R);
  if (!dati.maglie.length) return;
  // v3.00: chi sta nella scena è appena stato aggiornato insieme a lei (render.js): rifarlo corpo per corpo dava gli stessi numeri
  if (!scena || radiceDi(R.g) !== scena) R.g.updateWorldMatrix(true, true);
  for (const voce of dati.maglie) {
    const maglia = voce.oggetto;
    if (voce.limite.geometria !== maglia.geometry || voce.scheletro !== maglia.skeleton || !stessiAttributi(voce.limite.firma, maglia.geometry)) {
      voce.scheletro = maglia.skeleton;
      voce.limite = preparaLimite(maglia);
    }
    const limite = voce.limite, sfera = voce.sfera;
    let valido = limite.validi && matriceValida(R.g.matrixWorld) && matriceValida(maglia.matrixWorld);
    prefisso.identity();
    // Il renderer aggiorna bindMatrixInverse in updateMatrixWorld. Nel modo
    // attached meshWorld * bindMatrixInverse è identità anche dopo uno spostamento.
    if (maglia.bindMode === THREE.DetachedBindMode) {
      valido &&= matriceValida(maglia.bindMatrix);
      inversa.copy(maglia.bindMatrix).invert();
      prefisso.multiplyMatrices(maglia.matrixWorld, inversa);
    } else if (maglia.bindMode !== THREE.AttachedBindMode) valido = false;
    sfera.makeEmpty();
    for (let i = 0; valido && i < limite.raggi.length; i++) {
      if (limite.raggi[i] < 0) continue;
      const osso = maglia.skeleton.bones[i];
      valido = !!osso && matriceValida(osso.matrixWorld);
      if (!valido) break;
      matriceOsso.multiplyMatrices(prefisso, osso.matrixWorld);
      sferaOsso.center.setFromMatrixPosition(matriceOsso);
      sferaOsso.radius = limite.raggi[i] * scalaMassima(matriceOsso);
      sfera.union(sferaOsso);
    }
    // Margine per le piccole deformazioni dello shader e le espressioni del
    // viso originali. Nessuna sfera minima attorno al giocatore: il limite segue
    // la posa completa, comprese le gambe e le animazioni registrate.
    punto.setFromMatrixPosition(prefisso);
    sfera.radius = sfera.radius * limite.sommaMax + limite.erroreSomma * (sfera.center.distanceTo(punto) + maglia.matrixWorld.elements.slice(12, 15).reduce((s, x) => s + Math.abs(x), 0)) + MARGINE_SUPERFICIE;
    valido &&= Number.isFinite(sfera.radius) && sfera.radius > 0 && sfera.center.toArray().every(Number.isFinite);
    if (valido) {
      inversa.copy(maglia.matrixWorld).invert();
      // boundingSphere appartiene alla singola maglia, non alla geometria GLB
      // condivisa. Il renderer la riporta nel mondo con la propria matrixWorld.
      maglia.boundingSphere ??= new THREE.Sphere();
      maglia.boundingSphere.center.copy(sfera.center).applyMatrix4(inversa);
      maglia.boundingSphere.radius = sfera.radius * scalaMassima(inversa);
      maglia.frustumCulled = Number.isFinite(maglia.boundingSphere.radius) && maglia.boundingSphere.center.toArray().every(Number.isFinite);
    } else {
      // Una trasformazione invalida non deve far sparire un atleta.
      maglia.frustumCulled = false;
    }
  }
}

/** Dopo updateRig; conserva esattamente la visibilità decisa dal gioco. */
/** scena: quella appena aggiornata per intero da chi chiama (scene.updateMatrixWorld()); senza, ogni corpo si aggiorna da sé. */
export function aggiornaLimitiGiocatori(giocatori, comparse = [], scena = null) {
  for (const p of giocatori) aggiornaGiocatore(p, scena);
  for (const p of comparse) aggiornaGiocatore(p, scena);
}

function interseca(o, camera) {
  if (o.frustumCulled === false) return true;
  if (!matriceValida(o.matrixWorld)) return true;
  // Come WebGLRenderer: i layer del genitore non filtrano quelli dei figli.
  if (o.isSprite) return frustum.intersectsSprite(o);
  // Un limite non ancora disponibile su una maglia animata si conta per intero:
  // computeBoundingSphere di SkinnedMesh deformerebbe ogni vertice sulla CPU.
  if (o.isSkinnedMesh && !o.boundingSphere) return true;
  if (camera.isArrayCamera) return true;
  return o.intersectsFrustum ? o.intersectsFrustum(frustum) : frustum.intersectsObject(o);
}

function numeroIstanze(o, geometria) {
  if (o.isInstancedMesh) return Math.max(0, o.count);
  if (!geometria?.isInstancedBufferGeometry) return 1;
  let massimo = geometria._maxInstanceCount;
  if (massimo === undefined) {
    for (const attributo of Object.values(geometria.attributes)) {
      if (attributo.isInstancedBufferAttribute) {
        massimo = attributo.count * attributo.meshPerAttribute;
        break;
      }
      if (attributo.data?.isInstancedInterleavedBuffer) {
        massimo = attributo.data.count * attributo.data.meshPerAttribute;
        break;
      }
    }
  }
  return Math.max(0, Math.min(geometria.instanceCount, massimo ?? Infinity));
}

/**
 * Costo conservativo del passaggio principale, per il budget del pubblico 3D.
 * Include sfondo, gruppi, drawRange, istanze e doppio passaggio trasparente.
 * Il riflesso dell'acqua non esegue altri render sul profilo iPhone (DPR <= 1.5).
 */
export function stimacostoScena(scene, camera, { escludi = new Set(), altezzaCSS = globalThis.innerHeight, aggiornata = false } = {}) {
  // v3.00: aggiornata = chi chiama ha già aggiornato la scena in questa immagine e da allora nessun oggetto è stato mosso
  if (!aggiornata) scene.updateMatrixWorld();
  camera.updateWorldMatrix(true, false);
  proiezione.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(proiezione, THREE.WebGLCoordinateSystem, camera.reversedDepth);
  const costo = { triangoli: 0, chiamate: 0 };
  if (scene.background?.isTexture) {
    const mappa = scene.background.mapping;
    costo.triangoli = scene.background.isCubeTexture || mappa === THREE.EquirectangularReflectionMapping || mappa === THREE.EquirectangularRefractionMapping ? 12 : 2;
    costo.chiamate = 1;
  }
  function aggiungi(o, materiale, gruppo) {
    if (!materiale || materiale.visible === false) return;
    const geometria = o.geometry;
    const istanze = numeroIstanze(o, geometria);
    if (istanze === 0) return;
    const disponibile = o.isSprite ? 6 : geometria?.index?.count ?? geometria?.attributes.position?.count ?? 0;
    const intervallo = geometria?.drawRange || { start: 0, count: disponibile };
    const inizio = Math.max(0, intervallo.start, gruppo?.start ?? 0);
    const fine = Math.min(disponibile, intervallo.start + intervallo.count, gruppo ? gruppo.start + gruppo.count : Infinity);
    const elementi = fine - inizio;
    if (elementi < 0 || elementi === Infinity || Number.isNaN(elementi)) return;
    const effettivo = scene.overrideMaterial || materiale;
    const passaggi = effettivo.transparent === true && effettivo.side === THREE.DoubleSide && effettivo.forceSinglePass === false ? 2 : 1;
    costo.chiamate += passaggi;
    if ((o.isMesh || o.isSprite) && effettivo.wireframe !== true) costo.triangoli += Math.ceil(elementi / 3) * istanze * passaggi;
  }
  function visita(o) {
    if (o.visible === false || escludi.has(o) || o.userData.pubblico3D || o.userData.panchina3D) return;
    // La stima e il render devono usare gli stessi indici, anche dopo un cambio
    // o dopo che il replay ha ripristinato il taglio di capelli del giocatore.
    if (o.userData.cioccheAtleta && altezzaCSS>0) aggiornaCioccheInquadratura(o,camera,altezzaCSS);
    if (o.layers.test(camera.layers) && (o.isMesh || o.isSprite || o.isLine || o.isPoints) && interseca(o, camera)) {
      if (Array.isArray(o.material)) {
        for (const gruppo of o.geometry?.groups || []) aggiungi(o, o.material[gruppo.materialIndex], gruppo);
      } else aggiungi(o, o.material, null);
    }
    for (const figlio of o.children) visita(figlio);
  }
  visita(scene);
  return costo;
}
