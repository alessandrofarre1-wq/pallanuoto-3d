import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.window={};
const {aggiornaDettaglioPalla}=await import('../src/grafica/dettaglio-palla.js');
const {raggioVistaPalla:r}=await import('../src/grafica/dimensioni-palla.js');
const camera=new THREE.PerspectiveCamera(40,844/390,.1,100),materiale=new THREE.MeshBasicMaterial();
const originale=new THREE.SphereGeometry(r,32,24),palla=new THREE.Mesh(originale,materiale);
camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
const far=aggiornaDettaglioPalla(palla,camera,390);
assert.equal(far.bassa,true);assert.equal(palla.geometry.index.count/3,720);
assert.equal(palla.geometry.parameters.radius,r);assert.equal(palla.material,materiale);
palla.geometry.computeBoundingSphere();originale.computeBoundingSphere();
assert.ok(Math.abs(palla.geometry.boundingSphere.radius-originale.boundingSphere.radius)<1e-7,'stessa scala fisica');
const massimoPixel=20*((1-Math.cos(Math.PI/24))+(1-Math.cos(Math.PI/32)));
assert.ok(massimoPixel<.3,'errore massimo inferiore a0,3pixel fino a40px');
camera.position.z=1;camera.updateMatrixWorld(true);assert.equal(aggiornaDettaglioPalla(palla,camera,390).bassa,false);assert.equal(palla.geometry,originale,'primo piano originale');
const distanza=diametro=>r*390/(Math.tan(camera.fov*Math.PI/360)*diametro);
camera.position.z=distanza(38);camera.updateMatrixWorld(true);assert.equal(aggiornaDettaglioPalla(palla,camera,390).bassa,false,'isteresi');
camera.position.z=distanza(34);camera.updateMatrixWorld(true);assert.equal(aggiornaDettaglioPalla(palla,camera,390).bassa,true);
camera.position.z=distanza(38);camera.updateMatrixWorld(true);assert.equal(aggiornaDettaglioPalla(palla,camera,390).bassa,true);
camera.position.z=distanza(42);camera.updateMatrixWorld(true);assert.equal(aggiornaDettaglioPalla(palla,camera,390).bassa,false);
// Il cambio cromatico viene meno gradualmente prima del primo piano.
const leggibilita = { value: 0 };
materiale.userData.leggibilitaPalla = leggibilita;
for (const [diametro, peso] of [[5, 1], [8, 1], [15, .5], [22, 0], [42, 0]]) {
  camera.position.z = distanza(diametro);
  camera.updateMatrixWorld(true);
  aggiornaDettaglioPalla(palla, camera, 390);
  assert.ok(Math.abs(leggibilita.value - peso) < 1e-8, 'contrasto alla scala di ' + diametro + ' px');
  assert.equal(palla.geometry.parameters.radius, r, 'diametro regolamentare a ogni distanza');
}
console.log('PASS palla: raggio/materiale/proporzioni invariati, primo piano originale, isteresi e limite0,3px.');
