import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { creaOmbreAcqua } from '../src/grafica/illuminazione.js';
import { creaQualitaAdattiva } from '../src/grafica/qualita.js';
const q=creaQualitaAdattiva(1.5);
let dpr=1.5;
function frame(ms,attiva=true){ dpr=q.aggiorna(ms,attiva,dpr); }
function secondi(n,ms=1000/60){ for(let i=0;i<Math.ceil(n*1000/ms);i++) frame(ms); }
secondi(5); assert.equal(dpr,1.5,'60 fps conserva il dettaglio');
frame(40); secondi(3); assert.equal(dpr,1.5,'uno scatto isolato non riduce la qualità');
for(let i=0;i<180;i++) frame(i%6===0?30:16.67);
assert.ok(dpr<1.5,'gli scatti ripetuti attivano la riduzione');
secondi(30,33.33); assert.equal(dpr,1,'limite inferiore');
secondi(13); assert.equal(dpr,1.125,'recupero graduale dopo stabilità');
for(let i=0;i<180;i++) frame(33.33,false);
assert.equal(dpr,1.125,'il menu non cambia la qualità');
q.reset(); frame(5000); secondi(1); assert.equal(dpr,1.125,'ritorno da altra app escluso');
secondi(65); assert.equal(dpr,1.5,'recupero fino al dettaglio iniziale');
const piccolo=creaQualitaAdattiva(0.8);
assert.equal(piccolo.aggiorna(16,true,0.8),0.8,'rispetta dispositivi sotto DPR 1');
// I livelli muovono il dettaglio di acqua/tribuna alla prima interruzione utile.
const archivio = new Map();
const memoria = { getItem: k => archivio.get(k), setItem: (k,v) => archivio.set(k,v) };
// Su una TV 4K in modalità locale, 1 pixel CSS può costare già 8,3 milioni di pixel per vasca.
const qualitaTV = creaQualitaAdattiva(1, null, 2160);
let scalaTV = qualitaTV.iniziale;
assert.equal(Math.round(2160 * scalaTV),720);
for (let i=0;i<240;i++) scalaTV = qualitaTV.aggiorna(40, true, scalaTV);
assert.equal(Math.round(2160 * scalaTV),540);
for (let i=0;i<12000;i++) scalaTV = qualitaTV.aggiorna(16, true, scalaTV);
assert.equal(scalaTV,1,'la TV con margine torna alla sua risoluzione nativa');
assert.equal(creaQualitaAdattiva(1,{getItem:()=>'alta'},2160).iniziale,1);
const profili = creaQualitaAdattiva(1.5, memoria);
let scala = 1.5;
function azione(secondi, ms) {
  for (let i=0; i<Math.ceil(secondi*1000/ms); i++) scala=profili.aggiorna(ms, true, scala);
}
function pausa() { scala=profili.aggiorna(16, false, scala, true); }
assert.equal(profili.livello, 'bilanciata');
azione(3, 32);
assert.equal(profili.richiesto, 'fluida');
assert.equal(profili.livello, 'bilanciata', 'durante il tiro si adatta solo la risoluzione');
profili.aggiorna(16, false, scala, false);  // replay in corso
assert.equal(profili.livello, 'bilanciata');
pausa();
assert.equal(profili.livello, 'fluida');
azione(40, 1000/60); pausa();
assert.equal(scala,1.5);
assert.equal(profili.livello,'bilanciata', 'recupera un livello per volta, dopo la risoluzione');
azione(22, 1000/60);
assert.equal(profili.richiesto, 'alta');
azione(3, 33);
assert.equal(profili.richiesto, 'bilanciata', 'carico cambiato prima del fischio');
pausa(); assert.equal(profili.livello,'bilanciata');
azione(45, 1000/60); pausa();
assert.equal(profili.livello, 'alta');

profili.imposta('alta'); azione(10, 32); pausa();
assert.equal(profili.livello, 'alta', 'la riduzione della risoluzione conserva la scelta manuale');
assert.equal(creaQualitaAdattiva(1.5, memoria).preferenza, 'alta');
profili.imposta('sconosciuta'); assert.equal(profili.preferenza, 'alta');
profili.imposta('auto');
assert.equal(creaQualitaAdattiva(1.5, memoria).preferenza, 'auto');
const ristabilita = creaQualitaAdattiva(1.5);
let dprRecuperato = 1.5;
for(let i=0;i<70;i++) dprRecuperato=ristabilita.aggiorna(1000/30,true,dprRecuperato);
assert.equal(ristabilita.richiesto,'fluida');
for(let i=0;i<1660;i++) dprRecuperato=ristabilita.aggiorna(1000/60,true,dprRecuperato);
ristabilita.aggiorna(16,false,dprRecuperato,true);
assert.equal(dprRecuperato,1.5);
assert.equal(ristabilita.livello,'bilanciata','un breve rallentamento già risolto non svuota le tribune al fischio');
const guasta = creaQualitaAdattiva(1, {getItem: ()=>'vecchio-profilo'});
assert.equal(guasta.preferenza, 'auto','valore archiviato da una versione diversa');
const blocco = () => { throw Error('memoria bloccata'); };
const privata = creaQualitaAdattiva(1, {getItem: blocco, setItem: blocco});
privata.imposta('fluida'); assert.equal(privata.livello, 'fluida');
const scene=new THREE.Scene(), fondo=-2.15, aggiornaOmbre=creaOmbreAcqua(scene,fondo);
const ossa={};
for(const nome of ['collo','bacino','avamD','avamS','manoD','manoS','gambaD','gambaS','piedeD','piedeS']){
  ossa[nome]=new THREE.Bone();ossa[nome].matrixWorld.makeTranslation(1,0,2);
}
const g={excluded:true,mesh:{g:{visible:true},corpo:{ossa}}};
aggiornaOmbre([], [g]);
const ombre=scene.children[0],mani=ombre.geometry.getAttribute('mani'),matrice=new THREE.Matrix4();
ombre.getMatrixAt(0,matrice);
assert.equal(ombre.count,1,'ombra presente anche per il giocatore visibile durante il cambio');
assert.ok(Math.abs(matrice.elements[13]-fondo)<.01,'ombra sulle mattonelle');
const x=mani.getX(0), z=mani.getY(0);
assert.ok(x>1 && z<2,'proiezione opposta al sole');
ossa.manoD.matrixWorld.makeTranslation(1,1,2);
aggiornaOmbre([g]);
assert.ok(Math.abs(mani.getX(0)-x-1/3)<.001 && Math.abs(mani.getY(0)-z+14/30)<.001,'il braccio alzato proietta la posa effettiva');
assert.equal(mani.getZ(0),x,'la mano opposta resta ferma');
g.mesh.g.visible=false; aggiornaOmbre([g]);
assert.equal(ombre.count,0,'nessuna ombra per corpo nascosto');
const modello=fs.readFileSync(new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url));
const riserva=JSON.parse(fs.readFileSync(new URL('../src/grafica/modelli/riserva-indici.json',import.meta.url)));
assert.equal(riserva.sha256,createHash('sha256').update(modello).digest('hex'),'indici riserva aggiornati al modello originale');
assert.ok(riserva.triangoli<=2800 && riserva.indici.length===riserva.triangoli*3,'budget della riserva');
assert.ok(riserva.indici.every(i=>Number.isInteger(i)&&i>=0&&i<riserva.vertici),'indici riserva validi');
console.log('PASS qualità adattiva, ombre dalla posa e modello riserva');

const {avviaFotogrammiTV,preparaFotogrammaTV,fotogrammaDisegnatoTV} = await import('../src/tv/cadenza.js');
for (const hz of [30,60,120]) {
  let catture=0;
  const chiudi=avviaFotogrammiTV({requestFrame(){++catture;}});
  for(let i=0;i<hz*2;i++)if(preparaFotogrammaTV(i*1000/hz))fotogrammaDisegnatoTV();
  assert.equal(catture,60,'la diretta presenta 30 fotogrammi/s al televisore anche con un display da '+hz+' Hz');
  assert.equal(preparaFotogrammaTV(10000),true);
  assert.equal(preparaFotogrammaTV(10001),false,'dopo una pausa si salta al fotogramma corrente');
  chiudi();
  assert.ok(preparaFotogrammaTV(10002),'dopo la trasmissione torna il disegno a ogni RAF');
}
