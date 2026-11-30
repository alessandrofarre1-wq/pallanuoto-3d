import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {creaFolla,postiPubblico} from '../src/grafica/folla.js';
const dati=JSON.parse(fs.readFileSync(new URL('../public/modelli/folla/pubblico.json',import.meta.url)));
const scene=new THREE.Scene(),f=creaFolla(scene,dati,new THREE.Texture()),posti=postiPubblico();
assert.equal(dati.models.length,4);assert.equal(dati.frames,16);assert.equal(dati.models.flatMap(m=>m.clips).length,36);
assert.ok(posti.length>380&&posti.length<420,'tribune occupate con passaggi liberi');
assert.equal(f.mesh.count,posti.length);assert.equal(f.mesh.material.forceSinglePass,true);
for(const p of posti){assert.equal(Number.isFinite(p.y),true);if(Math.abs(p.x)<22&&p.z<-17)assert.ok(Math.abs(p.x-7.5)>.65&&Math.abs(p.x+7.5)>.65,'corridoi liberi');}
assert.equal(f.diagnosi().evento,0);
f.evento('gol','Gol',{squadra:{idx:1}});assert.equal(f.diagnosi().evento,3);f.aggiorna(2);assert.equal(f.diagnosi().evento,3);f.aggiorna(2.1);assert.equal(f.diagnosi().evento,0);
f.evento('parata','Parata!',{p:{team:{idx:0}}});assert.equal(f.diagnosi().evento,2);f.aggiorna(2);assert.equal(f.diagnosi().evento,0);
f.evento('fallo','Fallo');assert.equal(f.diagnosi().evento,0,'nessuna festa sul fallo');
f.evento('ripresa','Ripresa · Via!',{titolo:'Via!'});assert.equal(f.diagnosi().evento,4,'inizio reale, titolo distinto dal testo cronaca');
const sh={uniforms:{},vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader};f.mesh.material.onBeforeCompile(sh);
assert.ok(sh.fragmentShader.includes('uDurate[36]')&&sh.vertexShader.includes('vPersona=vec4'));
const sceneStatic=new THREE.Scene();
// Nessun modello originale da migliaia di triangoli viene clonato nel pubblico.
assert.equal(scene.children.length,2);assert.equal(sceneStatic.children.length,0);
assert.ok(f.diagnosi().triangoli<2800,'folla e poggiapiedi nel margine della vasca');
console.log('PASS folla:',JSON.stringify(f.diagnosi()),'4 persone,9 gesti,16 frame; reazioni, sedute, corridoi e shader.');
